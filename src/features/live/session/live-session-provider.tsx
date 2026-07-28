import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import type { CatalogProduct } from '@/features/catalog';
import {
  deriveStatus,
  initialSessionState,
  sessionReducer,
} from '@/features/live/hooks/live-session.reducer';
import { liveStreamService } from '@/features/live/session/live-stream-service';
import { getViewerId } from '@/features/live/session/viewer-identity';
import type { LiveSessionActions, LiveSessionState } from '@/features/live/types';
import { captureError } from '@/lib/log';
import {
  useGetLiveStreamsQuery,
  useGetStreamInfoQuery,
  useGetZegoTokenMutation,
} from '@/store/api/live-selling.api';
import { useGetProductsByIdsQuery } from '@/store/api/shopify.api';

/** The header timer and the transient-card pruning share one tick. */
const TICK_MS = 1000;

export type LiveSession = LiveSessionState & { actions: LiveSessionActions };

const LiveSessionContext = createContext<LiveSession | null>(null);

/**
 * Reads the shared live session.
 *
 * The session lives above the navigator rather than inside the live screen because two places
 * render the same stream — the Home card and the full-screen player — and the Zego engine holds
 * exactly one room. Owning it per screen meant whichever screen unmounted first tore the other's
 * video down. Surfaces now just bind themselves as render targets; see `LiveVideoSurface`.
 */
export function useLiveSession(): LiveSession {
  const session = useContext(LiveSessionContext);
  if (!session) throw new Error('useLiveSession must be used inside LiveSessionProvider');
  return session;
}

type ProviderProps = {
  /** Shown next to the viewer's own comments and sent with them. */
  viewerName?: string | null;
  children: ReactNode;
};

function useSessionValue(streamingId: string | undefined, viewerNameInput?: string | null) {
  const [state, dispatch] = useReducer(sessionReducer, initialSessionState);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [muted, setMuted] = useState(false);
  const viewerIdRef = useRef<string | null>(null);

  const viewerName = viewerNameInput?.trim() || 'Anonymous';

  // Poll so a stream ending (or the host swapping product set) is noticed without a manual
  // refresh. The Zego channels cover in-stream changes; this covers the record itself.
  const { data: stream } = useGetStreamInfoQuery(streamingId ?? '', {
    skip: !streamingId,
    pollingInterval: 30_000,
  });
  const [fetchToken] = useGetZegoTokenMutation();

  useEffect(() => {
    dispatch({ kind: 'reset' });
    setError(null);
  }, [streamingId]);

  useEffect(() => {
    const unsubscribe = liveStreamService.subscribe((event) => {
      dispatch({ kind: 'event', event, at: Date.now() });
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!stream || stream.status !== 'live') return;
    let cancelled = false;

    async function join() {
      try {
        setJoining(true);
        const viewerId = await getViewerId();
        viewerIdRef.current = viewerId;
        const token = await fetchToken({
          viewerId,
          streamingId: stream!.streamingId,
        }).unwrap();
        if (!token) throw new Error('Could not get a stream token');
        if (cancelled) return;
        await liveStreamService.join({
          streamingId: stream!.streamingId,
          roomId: stream!.roomId,
          mixedStreamId: stream!.mixedStreamId,
          viewerId,
          viewerName,
          token,
        });
      } catch (caught) {
        captureError(caught, { at: 'useLiveSession.join', streamingId });
        if (!cancelled) setError('Could not join the live stream');
      } finally {
        if (!cancelled) setJoining(false);
      }
    }

    join();

    return () => {
      cancelled = true;
      // Releases the room but leaves the engine alive. A mini-player would hoist this hook to a
      // provider so leaving the screen no longer ends the session.
      liveStreamService
        .leave()
        .catch((caught) => captureError(caught, { at: 'useLiveSession.leave' }));
    };
    // viewerName intentionally excluded: it changes when the customer loads, and rejoining the
    // room mid-stream to relabel comments is not worth a video interruption.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream?.streamingId, stream?.status, fetchToken]);

  const status = deriveStatus(state, !!stream, joining, error, stream?.status === 'live');

  // Anything that takes the app out of the foreground — a share sheet the user completes, a
  // notification, the app switcher — tears down the video surface without ending the session.
  // Zego reconnects the room on its own, but the render target has to be re-issued.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') return;
      liveStreamService
        .refreshPlayback()
        .catch((caught) => captureError(caught, { at: 'useLiveSession.refreshPlayback' }));
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (status !== 'playing' && state.sold.length === 0 && state.reactions.length === 0) return;
    const timer = setInterval(() => {
      const at = Date.now();
      setNow(at);
      dispatch({ kind: 'prune', now: at });
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [status, state.sold.length, state.reactions.length]);

  // Host order first, then anything added mid-stream, minus anything withdrawn.
  const productGids = useMemo(() => {
    if (!stream) return [];
    const fromRecord = stream.products.map((p) => p.storeProductId);
    const merged = [...fromRecord];
    for (const id of state.extraStoreProductIds) {
      if (!merged.includes(id)) merged.push(id);
    }
    return merged
      .filter((id) => !state.removedStoreProductIds.includes(id))
      .map((id) => `gid://shopify/Product/${id}`);
  }, [stream, state.extraStoreProductIds, state.removedStoreProductIds]);

  const { data: products = [] } = useGetProductsByIdsQuery(productGids, {
    skip: productGids.length === 0,
  });

  const activeProduct = useMemo<CatalogProduct | null>(() => {
    if (!products.length) return null;
    const preferred =
      state.activeStoreProductId ??
      stream?.products.find((p) => p.isCurrent)?.storeProductId ??
      stream?.products[0]?.storeProductId;
    if (!preferred) return products[0] ?? null;
    return products.find((p) => p.id.endsWith(`/${preferred}`)) ?? products[0] ?? null;
  }, [products, state.activeStoreProductId, stream]);

  const multiplier = state.multiplierOverride ?? stream?.viewerMultiplier ?? 1;
  const elapsedMs = stream?.startedAtMs ? Math.max(0, now - stream.startedAtMs) : 0;

  const bindVideoView = useCallback((reactTag: number | null, force = false) => {
    liveStreamService
      .bindView(reactTag, force)
      .catch((caught) => captureError(caught, { at: 'useLiveSession.bindView' }));
  }, []);

  const sendComment = useCallback(async (text: string) => {
    if (!text.trim()) return;
    try {
      // The host mutes by device; a per-install viewer id is the same granularity.
      const deviceId = viewerIdRef.current ?? (await getViewerId());
      const own = await liveStreamService.sendComment(text, deviceId);
      if (own) dispatch({ kind: 'ownComment', comment: own });
    } catch (caught) {
      captureError(caught, { at: 'useLiveSession.sendComment' });
    }
  }, []);

  const sendReaction = useCallback(async (reactionUrl: string) => {
    try {
      await liveStreamService.sendReaction(reactionUrl);
    } catch (caught) {
      captureError(caught, { at: 'useLiveSession.sendReaction' });
    }
  }, []);

  const announceAddToCart = useCallback(async (productTitle: string) => {
    try {
      await liveStreamService.sendCartAnnouncement(productTitle);
    } catch (caught) {
      captureError(caught, { at: 'useLiveSession.announceAddToCart' });
    }
  }, []);

  const applyMuted = useCallback((next: boolean) => {
    setMuted(next);
    liveStreamService.setMuted(next);
  }, []);

  // Stable identity: callers put `actions` in effect dependency arrays, and a fresh object each
  // render makes those effects re-run every render — which meant re-binding the video (a real
  // `startPlayingStream` call) on every state tick.
  const actions = useMemo<LiveSessionActions>(
    () => ({
      bindVideoView,
      sendComment,
      sendReaction,
      announceAddToCart,
      setMuted: applyMuted,
    }),
    [bindVideoView, sendComment, sendReaction, announceAddToCart, applyMuted]
  );

  return {
    status,
    stream: stream ?? null,
    viewerCount: Math.round(state.rawViewerCount * multiplier),
    rawViewerCount: state.rawViewerCount,
    comments: state.comments,
    activeProduct,
    products,
    sold: state.sold,
    reactions: state.reactions,
    muted,
    videoTag: state.videoTag,
    elapsedMs,
    error,
    actions,
  };
}

/**
 * Joins whichever stream is on air and holds it for the whole app.
 *
 * Nothing is joined while no stream is live, so the engine stays idle on an ordinary session.
 */
export function LiveSessionProvider({ viewerName, children }: ProviderProps) {
  const { data: streams = [] } = useGetLiveStreamsQuery(undefined, { pollingInterval: 60_000 });
  const liveId = useMemo(
    () => streams.find((item) => item.status === 'live')?.streamingId,
    [streams]
  );
  const session = useSessionValue(liveId, viewerName);

  return <LiveSessionContext.Provider value={session}>{children}</LiveSessionContext.Provider>;
}
