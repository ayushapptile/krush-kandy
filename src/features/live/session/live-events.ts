/**
 * Domain events the live session emits, translated out of Zego's channels.
 *
 * The wire shapes are dictated by the host, misspellings included (`REACTION_ANNOUCEMENT`,
 * `CART_ANNOUCEMENT`) — match them exactly. Anything unrecognised surfaces as `unknown` so a
 * new host-side message is visible rather than silently dropped.
 */

export const COMMENT_SOURCES = ['USER', 'MODERATOR', 'HOST', 'TIP'] as const;
export type CommentSource = (typeof COMMENT_SOURCES)[number];

export type LiveComment = {
  id: string;
  text: string;
  userName: string;
  source: CommentSource;
  /** Present only for TIP comments. */
  tipAmount?: string;
  /** True for comments this device sent, so the UI can align them like the host's. */
  isOwn: boolean;
};

export type SoldAnnouncement = {
  productName: string;
  variantLabel: string | null;
  quantity: number;
  productImage: string | null;
};

export type LiveEvent =
  /**
   * Connection only. A drop here is transient — backgrounding the app disconnects the room and
   * Zego reconnects on its own — so it must never be read as the stream being over.
   */
  | { type: 'roomState'; connected: boolean }
  /** Authoritative: the host ended the broadcast. */
  | { type: 'streamEnded' }
  | { type: 'publisher'; publishing: boolean }
  /** Host camera or mic dropped — the UI shows "Waiting for host to present". */
  | { type: 'hostMedia'; videoBroken: boolean; audioBroken: boolean }
  | { type: 'viewers'; count: number }
  | { type: 'productChange'; storeProductId: string }
  | { type: 'productRemoved'; storeProductId: string }
  | { type: 'viewerMultiplier'; multiplier: number }
  | { type: 'comment'; comment: LiveComment }
  | { type: 'reaction'; reactionUrl: string; userName: string }
  | { type: 'cartAnnouncement'; productTitle: string; userName: string }
  | { type: 'sold'; announcement: SoldAnnouncement }
  | { type: 'pollStarted'; poll: unknown }
  | { type: 'pollResults'; results: unknown }
  | { type: 'pollEnded' }
  | { type: 'giveawayStarted'; productId: string; variantId: string | null }
  | { type: 'giveawayEnded'; productId: string; winner: unknown }
  | { type: 'mutedUsers'; deviceIds: string[] }
  /** Which native view the engine is rendering into; null when nothing is playing. */
  | { type: 'videoBound'; tag: number | null }
  /** Cohost mix turned on/off; the service swaps the played stream itself. */
  | { type: 'mixer'; active: boolean }
  | { type: 'unknown'; channel: string; payload: unknown };

export type LiveEventListener = (event: LiveEvent) => void;
