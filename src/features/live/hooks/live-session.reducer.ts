import type { LiveComment, LiveEvent } from '@/features/live/session/live-events';
import type { FloatingReaction, LiveSessionStatus, SoldCard } from '@/features/live/types';

/** Rolling window. The old widget kept 1000; nothing on screen reaches past a few dozen. */
const MAX_COMMENTS = 300;
const MAX_SOLD_CARDS = 4;
const MAX_REACTIONS = 30;

export type SessionReducerState = {
  connected: boolean;
  ended: boolean;
  publishing: boolean;
  videoBroken: boolean;
  audioBroken: boolean;
  rawViewerCount: number;
  /** Set only once a MULTIPLIER_CHANGE arrives; until then the stream record's value stands. */
  multiplierOverride: number | null;
  comments: LiveComment[];
  /** From PRODUCT_CHANGE. Null means fall back to the record's `is_current` product. */
  activeStoreProductId: string | null;
  /** Products the host added mid-stream that were not in `product_info`. */
  extraStoreProductIds: string[];
  removedStoreProductIds: string[];
  sold: SoldCard[];
  reactions: FloatingReaction[];
  mutedDeviceIds: string[];
  /** The view the engine is drawing into, so a surface can tell whether it owns the picture. */
  videoTag: number | null;
  seq: number;
};

export const initialSessionState: SessionReducerState = {
  connected: false,
  ended: false,
  publishing: false,
  videoBroken: false,
  audioBroken: false,
  rawViewerCount: 0,
  multiplierOverride: null,
  comments: [],
  activeStoreProductId: null,
  extraStoreProductIds: [],
  removedStoreProductIds: [],
  sold: [],
  reactions: [],
  mutedDeviceIds: [],
  videoTag: null,
  seq: 0,
};

/** Transient cards carry their own lifetime; `prune` is driven by the same 1s tick as the timer. */
export const SOLD_CARD_MS = 6000;
export const REACTION_MS = 4000;

export type SessionAction =
  | { kind: 'event'; event: LiveEvent; at: number }
  | { kind: 'ownComment'; comment: LiveComment }
  | { kind: 'prune'; now: number }
  | { kind: 'reset' };

export function sessionReducer(
  state: SessionReducerState,
  action: SessionAction
): SessionReducerState {
  switch (action.kind) {
    case 'reset':
      return initialSessionState;

    case 'ownComment':
      return { ...state, comments: append(state.comments, action.comment, MAX_COMMENTS) };

    case 'prune': {
      const sold = state.sold.filter((card) => action.now - card.createdAt < SOLD_CARD_MS);
      const reactions = state.reactions.filter((r) => action.now - r.createdAt < REACTION_MS);
      if (sold.length === state.sold.length && reactions.length === state.reactions.length) {
        return state;
      }
      return { ...state, sold, reactions };
    }

    case 'event':
      return applyEvent(state, action.event, action.at);
  }
}

function applyEvent(state: SessionReducerState, event: LiveEvent, at: number): SessionReducerState {
  switch (event.type) {
    case 'roomState':
      return { ...state, connected: event.connected };

    case 'streamEnded':
      return { ...state, ended: true };

    case 'publisher':
      return { ...state, publishing: event.publishing };

    case 'hostMedia':
      return { ...state, videoBroken: event.videoBroken, audioBroken: event.audioBroken };

    case 'viewers':
      return { ...state, rawViewerCount: event.count };

    case 'viewerMultiplier':
      return { ...state, multiplierOverride: event.multiplier };

    case 'productChange':
      return {
        ...state,
        activeStoreProductId: event.storeProductId,
        removedStoreProductIds: state.removedStoreProductIds.filter(
          (id) => id !== event.storeProductId
        ),
        extraStoreProductIds: state.extraStoreProductIds.includes(event.storeProductId)
          ? state.extraStoreProductIds
          : [...state.extraStoreProductIds, event.storeProductId],
      };

    case 'productRemoved':
      return {
        ...state,
        removedStoreProductIds: state.removedStoreProductIds.includes(event.storeProductId)
          ? state.removedStoreProductIds
          : [...state.removedStoreProductIds, event.storeProductId],
        activeStoreProductId:
          state.activeStoreProductId === event.storeProductId ? null : state.activeStoreProductId,
      };

    case 'comment':
      return { ...state, comments: append(state.comments, event.comment, MAX_COMMENTS) };

    case 'reaction': {
      const seq = state.seq + 1;
      return {
        ...state,
        seq,
        reactions: append(
          state.reactions,
          {
            id: `r${seq}`,
            reactionUrl: event.reactionUrl,
            userName: event.userName,
            createdAt: at,
          },
          MAX_REACTIONS
        ),
      };
    }

    case 'sold': {
      const seq = state.seq + 1;
      return {
        ...state,
        seq,
        sold: append(
          state.sold,
          { ...event.announcement, id: `s${seq}`, createdAt: at },
          MAX_SOLD_CARDS
        ),
      };
    }

    case 'mutedUsers':
      return { ...state, mutedDeviceIds: event.deviceIds };

    case 'videoBound':
      return { ...state, videoTag: event.tag };

    // Handled by the service (mixer) or owned by later steps (polls, giveaways). Kept explicit
    // so adding their UI is a compile error away, not a silent no-op.
    case 'mixer':
    case 'cartAnnouncement':
    case 'pollStarted':
    case 'pollResults':
    case 'pollEnded':
    case 'giveawayStarted':
    case 'giveawayEnded':
    case 'unknown':
      return state;
  }
}

function append<T>(list: T[], item: T, max: number): T[] {
  const next = list.length >= max ? list.slice(list.length - max + 1) : list;
  return [...next, item];
}

export function deriveStatus(
  state: SessionReducerState,
  hasStream: boolean,
  joining: boolean,
  error: string | null,
  /** From the polled stream record — the server's own view, and the tiebreaker. */
  serverSaysLive: boolean
): LiveSessionStatus {
  if (error) return 'error';
  if (!hasStream) return 'loading';
  // Only an explicit host signal, or the record itself, ends a stream. A dropped socket shows as
  // reconnecting: backgrounding the app disconnects the room and Zego recovers by itself.
  if (state.ended || !serverSaysLive) return 'ended';
  if (joining || !state.connected) return 'connecting';
  if (!state.publishing || state.videoBroken) return 'waitingForHost';
  return 'playing';
}
