/**
 * `/live-streaming/plugin/{brandId}` returns the raw stream documents, dashboard fields and
 * all. Only what a viewer needs survives this mapper.
 */

export type RawStreamProduct = {
  product_id?: string | null;
  store_product_id?: string | null;
  product_name?: string | null;
  product_price?: string | null;
  product_url?: string | null;
  product_thumbnail?: { url?: string | null; altText?: string | null } | null;
  /** The host marks exactly one product current; do not assume index 0. */
  is_current?: boolean | null;
  start_time?: number | null;
  sell_id?: string | null;
};

export type RawProductSegment = {
  product_id: string;
  /** Milliseconds from the recording's reference time — the replay timeline. */
  start_time: number;
  sequence: number;
};

export type RawLiveStream = {
  streaming_id: string;
  room_id: string;
  /** Provided by the service during a cohost mix; never construct `${id}_mixed` by hand. */
  mixed_stream_id?: string | null;
  streaming_name?: string | null;
  streaming_description?: string | null;
  streaming_thumbnail?: string | null;
  streaming_status: number;
  start_time_unix?: number | null;
  /** When the host actually went live, which is what the on-screen timer counts from. */
  actual_start_time_unix?: number | null;
  company_name?: string | null;
  allow_auction?: boolean | null;
  product_info?: RawStreamProduct[] | null;
  product_segments?: RawProductSegment[] | null;
  meta?: Record<string, unknown> | null;
};

export type RawLiveStreams = { data?: RawLiveStream[] | null };
export type RawStreamInfo = { data?: RawLiveStream | null };
export type RawZegoToken = { data?: string | null };

export type LiveStreamStatus = 'live' | 'scheduled' | 'ended';

export type LiveStreamProduct = {
  storeProductId: string;
  /** Ready for `getProductsByIds`. */
  productGid: string;
  name: string;
  price: string | null;
  thumbnailUrl: string | null;
  isCurrent: boolean;
  /** Ms offset the host switched to this product; drives replay seeking. */
  startedAtMs: number | null;
};

export type LiveStream = {
  streamingId: string;
  roomId: string;
  mixedStreamId: string | null;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  status: LiveStreamStatus;
  isAuction: boolean;
  /** Epoch ms the stream went live, or null when it has not started. */
  startedAtMs: number | null;
  scheduledAtMs: number | null;
  hostName: string | null;
  /** The host inflates the displayed audience by this factor. 1 means untouched. */
  viewerMultiplier: number;
  products: LiveStreamProduct[];
  productSegments: RawProductSegment[];
};

function toStatus(status: number): LiveStreamStatus {
  if (status === 2) return 'live';
  if (status === 1) return 'scheduled';
  return 'ended';
}

function toSeconds(unix: number | null | undefined): number | null {
  return unix ? unix * 1000 : null;
}

export function toLiveStreamProduct(raw: RawStreamProduct): LiveStreamProduct | null {
  const storeProductId = raw.store_product_id ?? raw.product_id;
  if (!storeProductId) return null;
  return {
    storeProductId,
    productGid: `gid://shopify/Product/${storeProductId}`,
    name: raw.product_name ?? '',
    price: raw.product_price ?? null,
    thumbnailUrl: raw.product_thumbnail?.url ?? null,
    isCurrent: !!raw.is_current,
    startedAtMs: raw.start_time ?? null,
  };
}

export function toLiveStream(raw: RawLiveStream): LiveStream {
  const multiplier = Number(raw.meta?.viewMultiplier ?? 1);
  return {
    streamingId: raw.streaming_id,
    roomId: raw.room_id,
    mixedStreamId: raw.mixed_stream_id ?? null,
    title: raw.streaming_name ?? '',
    description: raw.streaming_description ?? null,
    thumbnailUrl: raw.streaming_thumbnail ?? null,
    status: toStatus(raw.streaming_status),
    isAuction: !!raw.allow_auction,
    startedAtMs: toSeconds(raw.actual_start_time_unix),
    scheduledAtMs: toSeconds(raw.start_time_unix),
    hostName: raw.company_name ?? null,
    viewerMultiplier: Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1,
    products: (raw.product_info ?? [])
      .map(toLiveStreamProduct)
      .filter((p): p is LiveStreamProduct => !!p),
    productSegments: raw.product_segments ?? [],
  };
}

export function toLiveStreams(response: RawLiveStreams): LiveStream[] {
  return (response?.data ?? [])
    .filter((raw) => raw?.streaming_id && raw?.room_id)
    .map(toLiveStream)
    .sort((a, b) => (a.scheduledAtMs ?? 0) - (b.scheduledAtMs ?? 0));
}
