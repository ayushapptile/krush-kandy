import type { CatalogProduct } from '@/features/catalog';
import type { LiveComment, SoldAnnouncement } from '@/features/live/session/live-events';
import type { LiveStream } from '@/store/api/mappers/live-stream.mapper';

export type LiveSessionStatus =
  | 'loading'
  | 'connecting'
  /** Connected, but the host's camera is off or they stopped publishing. */
  | 'waitingForHost'
  | 'playing'
  | 'ended'
  | 'error';

export type FloatingReaction = {
  id: string;
  reactionUrl: string;
  userName: string;
  createdAt: number;
};

export type SoldCard = SoldAnnouncement & { id: string; createdAt: number };

/**
 * What the overlay renders from. Replay will produce this same shape from a recording plus
 * persisted comments and `product_segments`, which is why nothing here mentions Zego and the
 * capability flags are explicit rather than implied by a `kind` check at each call site.
 */
export type LiveSessionState = {
  status: LiveSessionStatus;
  stream: LiveStream | null;
  /** Already multiplied by the host's `viewMultiplier`; see `rawViewerCount` for the truth. */
  viewerCount: number;
  rawViewerCount: number;
  comments: LiveComment[];
  /** The product the host is currently featuring, resolved against Shopify. */
  activeProduct: CatalogProduct | null;
  /** Everything shown in the Shop All sheet, in the order the host added it. */
  products: CatalogProduct[];
  sold: SoldCard[];
  reactions: FloatingReaction[];
  muted: boolean;
  /** Native view currently rendering the stream; a surface compares its own tag against this. */
  videoTag: number | null;
  /** Ms since the host went live; 0 when not started. Drives the header timer. */
  elapsedMs: number;
  error: string | null;
};

export type LiveSessionCapabilities = {
  canComment: boolean;
  canReact: boolean;
  canShop: boolean;
  /** Replays show a scrubber and a total duration instead of a LIVE pill. */
  showLiveBadge: boolean;
  showViewerCount: boolean;
};

/** A recording: shop and scrub, but nothing to publish into and no audience to count. */
export const REPLAY_CAPABILITIES: LiveSessionCapabilities = {
  canComment: false,
  canReact: false,
  canShop: true,
  showLiveBadge: false,
  showViewerCount: false,
};

export const LIVE_CAPABILITIES: LiveSessionCapabilities = {
  canComment: true,
  canReact: true,
  canShop: true,
  showLiveBadge: true,
  showViewerCount: true,
};

export type LiveSessionActions = {
  /** Hand the native video view to the session. Rebindable. */
  bindVideoView: (reactTag: number | null, force?: boolean) => void;
  sendComment: (text: string) => Promise<void>;
  sendReaction: (reactionUrl: string) => Promise<void>;
  announceAddToCart: (productTitle: string) => Promise<void>;
  setMuted: (muted: boolean) => void;
};
