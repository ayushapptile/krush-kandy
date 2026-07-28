import { useMemo } from 'react';

import type { CatalogProduct } from '@/features/catalog';
import type { LiveSessionActions, LiveSessionState } from '@/features/live/types';
import type { Replay, ReplaySegment } from '@/store/api/mappers/replay.mapper';

type Options = {
  replay: Replay | undefined;
  products: CatalogProduct[];
  segments: ReplaySegment[];
  /** Playhead in ms. */
  positionMs: number;
  isLoading: boolean;
  hasFinished: boolean;
  muted: boolean;
  onToggleMuted: (muted: boolean) => void;
};

/**
 * Presents a recording as the same shape the live overlay renders.
 *
 * The point of the state/capabilities split is here: nothing in this file knows about Zego, and
 * the overlay does not know it is watching a recording. The active product follows the playhead
 * through the recording's product windows, so a replay reproduces the host's running order
 * rather than showing a flat list.
 */
export function useReplaySession({
  replay,
  products,
  segments,
  positionMs,
  isLoading,
  hasFinished,
  muted,
  onToggleMuted,
}: Options): LiveSessionState & { actions: LiveSessionActions } {
  const activeProduct = useMemo<CatalogProduct | null>(() => {
    if (!products.length) return null;
    const byGid = (gid: string) => products.find((product) => product.id === gid) ?? null;

    // The window the playhead sits inside — the host's actual choice at this moment.
    const current = [...segments]
      .reverse()
      .find((segment) => positionMs >= segment.startMs && positionMs < segment.endMs);
    if (current) return byGid(current.productGid);

    // In a gap between windows, hold the last product shown rather than blanking mid-sentence.
    const previous = [...segments].reverse().find((segment) => positionMs >= segment.startMs);
    if (previous) return byGid(previous.productGid);

    // Before the first window. Recordings routinely open with minutes of intro before the host
    // picks anything up — that stretch would otherwise show an empty card on a shoppable replay,
    // so lead with what the sale opened on. Segments are sorted, so [0] is the earliest.
    const first = segments[0];
    return first ? byGid(first.productGid) : products[0];
  }, [products, segments, positionMs]);

  const actions = useMemo<LiveSessionActions>(
    () => ({
      // A recording has no room to publish into, and the overlay hides these controls anyway
      // through `REPLAY_CAPABILITIES` — the no-ops exist so the contract stays satisfied.
      bindVideoView: () => {},
      sendComment: async () => {},
      sendReaction: async () => {},
      announceAddToCart: async () => {},
      setMuted: onToggleMuted,
    }),
    [onToggleMuted]
  );

  return {
    status: isLoading ? 'loading' : hasFinished ? 'ended' : 'playing',
    stream: null,
    viewerCount: 0,
    rawViewerCount: 0,
    comments: [],
    activeProduct,
    products,
    sold: [],
    reactions: [],
    muted,
    videoTag: null,
    // The header timer shows how far into the recording you are.
    elapsedMs: positionMs,
    error: replay || isLoading ? null : 'That replay is unavailable',
    actions,
  };
}
