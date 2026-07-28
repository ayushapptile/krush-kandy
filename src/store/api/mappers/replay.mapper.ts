/**
 * `/widget/plugin/shoppable-feeds` is one generic feed endpoint — replays, reels and live
 * entries all arrive through it, distinguished only by `sf_type`. Anything that is not a
 * finished livestream is dropped here so callers never have to re-check.
 */
const REPLAY_SF_TYPE = 'livestream_replay';

type RawProductInfo = {
  store_product_id?: string;
  product_id?: string;
  product_name?: string;
  product_thumbnail?: { url?: string | null } | null;
  start_time?: number | null;
};

export type RawShoppableFeed = {
  feed_id: string;
  streaming_id: string;
  title?: string | null;
  description?: string | null;
  thumbnail?: string | null;
  thumbnail_image?: string | null;
  streaming_thumbnail_image?: string | null;
  streaming_url?: string | null;
  url?: string | null;
  product_ids?: string[] | null;
  product_info?: RawProductInfo[] | null;
  sf_type?: string | null;
  isClip?: boolean | null;
  watched?: number | null;
  like_count?: number | null;
  published_at?: string | null;
  created_at?: string | null;
};

export type RawShoppableFeeds = {
  data: {
    feeds: RawShoppableFeed[];
    pagination: { limit: number; offset: number; has_more: boolean };
  };
};

export type RawFeedChunks = {
  data: {
    pagination: { totalItems: number; totalPages: number; currentPage: number };
    streaming_shoppable_feeds: RawShoppableFeed[];
  };
};

export type Replay = {
  id: string;
  streamingId: string;
  title: string;
  /** HLS playlist. Only `streaming_url`/`url` differ for clips, where a trim is appended. */
  videoUrl: string | null;
  thumbnailUrl: string | null;
  /** Shopify product GIDs, ready for `getProductsByIds`. */
  productIds: string[];
  /**
   * In-app plays, incremented by the app's own view-count call. Production's pill shows
   * CommentSold's `peak_viewers` instead, which the replay migration does not carry over —
   * nothing in the live-selling payload exposes it, so this is the only count available.
   */
  viewCount: number;
  publishedAt: string | null;
};

export type ReplayFeed = {
  replays: Replay[];
  hasMore: boolean;
};

/** A single product's segment of a replay: the same playlist trimmed to when it was shown. */
export type ReplayChunk = {
  id: string;
  productId: string | null;
  productTitle: string;
  thumbnailUrl: string | null;
  videoUrl: string | null;
};

const SHOPIFY_PRODUCT_GID = 'gid://shopify/Product/';

/** The service stores bare numeric Shopify ids; every query in the app speaks GIDs. */
export function toProductGid(id: string): string {
  return id.startsWith('gid://') ? id : `${SHOPIFY_PRODUCT_GID}${id}`;
}

/**
 * The encoder's poster, falling back to the first product's image. A replay migrated before
 * its Bunny encode finishes has no poster of its own, and a card with a grey box reads as
 * broken — the lead product is what the sale opened on, so it stands in well.
 */
function toThumbnailUrl(raw: RawShoppableFeed): string | null {
  return (
    raw.thumbnail ||
    raw.thumbnail_image ||
    raw.streaming_thumbnail_image ||
    raw.product_info?.[0]?.product_thumbnail?.url ||
    null
  );
}

function toReplay(raw: RawShoppableFeed): Replay {
  return {
    id: raw.feed_id,
    streamingId: raw.streaming_id,
    title: raw.title?.trim() || raw.description?.trim() || '',
    videoUrl: raw.streaming_url || raw.url || null,
    thumbnailUrl: toThumbnailUrl(raw),
    productIds: (raw.product_ids ?? []).map(toProductGid),
    viewCount: raw.watched ?? 0,
    publishedAt: raw.published_at ?? raw.created_at ?? null,
  };
}

export function toReplayFeed(response: RawShoppableFeeds): ReplayFeed {
  const feeds = response.data?.feeds ?? [];
  return {
    replays: feeds
      .filter((feed) => feed.sf_type === REPLAY_SF_TYPE && !feed.isClip)
      .filter((feed) => !!(feed.streaming_url || feed.url))
      .map(toReplay),
    hasMore: response.data?.pagination?.has_more ?? false,
  };
}

export function toReplayChunks(response: RawFeedChunks): ReplayChunk[] {
  return (response.data?.streaming_shoppable_feeds ?? []).map((raw) => {
    const product = raw.product_info?.[0];
    const productId = product?.store_product_id ?? product?.product_id ?? null;
    return {
      id: raw.feed_id,
      productId: productId ? toProductGid(productId) : null,
      productTitle: product?.product_name ?? '',
      thumbnailUrl: raw.thumbnail || raw.thumbnail_image || null,
      videoUrl: raw.streaming_url || raw.url || null,
    };
  });
}

/** `{ "<storeProductId>": [{ start_time, end_time }] }`, in ms from the start of the recording. */
export type RawProductTimes = {
  data?: Record<string, { start_time?: number; end_time?: number }[]> | null;
};

/** When a product was on screen during the recording, so a replay can follow the host. */
export type ReplaySegment = {
  storeProductId: string;
  productGid: string;
  startMs: number;
  endMs: number;
};

export function toReplaySegments(response: RawProductTimes): ReplaySegment[] {
  const entries = Object.entries(response?.data ?? {});
  return entries
    .flatMap(([storeProductId, windows]) =>
      (windows ?? [])
        .filter((window) => Number.isFinite(window?.start_time))
        .map((window) => ({
          storeProductId,
          productGid: toProductGid(storeProductId),
          startMs: Number(window.start_time),
          endMs: Number.isFinite(window.end_time)
            ? Number(window.end_time)
            : Number.MAX_SAFE_INTEGER,
        }))
    )
    .sort((a, b) => a.startMs - b.startMs);
}
