export type ProductMediaKind = 'image' | 'video' | 'external-video';

export type ProductMediaItem = {
  id: string;
  kind: ProductMediaKind;
  alt: string | null;
  /** Still frame — Shopify provides one for videos too, so it doubles as a poster. */
  posterUrl: string | null;
  /** Playable file for `Video`; null for images and external video. */
  videoUrl: string | null;
  /** YouTube/Vimeo embed for `ExternalVideo`; null otherwise. */
  embeddedUrl: string | null;
};

const VIDEO_CONTENT_TYPES = new Set(['VIDEO', 'EXTERNAL_VIDEO']);

export function isVideoContentType(mediaContentType: string): boolean {
  return VIDEO_CONTENT_TYPES.has(mediaContentType);
}

export function hasVideoContentType(mediaContentTypes: string[]): boolean {
  return mediaContentTypes.some(isVideoContentType);
}

export function isVideoMedia(item: ProductMediaItem): boolean {
  return item.kind === 'video' || item.kind === 'external-video';
}

export function findFirstVideoIndex(media: ProductMediaItem[]): number {
  return media.findIndex(isVideoMedia);
}

export function findFirstImageIndex(media: ProductMediaItem[]): number {
  return media.findIndex((item) => item.kind === 'image');
}

/**
 * Poster of the first still image. Videos are hoisted to index 0, so `media[0]` would be
 * a video frame — wrong for thumbnails like the add-to-cart sheet. Falls back to the
 * first item for video-only products.
 */
export function findFirstImageUrl(media: ProductMediaItem[]): string | null {
  const index = findFirstImageIndex(media);
  const item = index >= 0 ? media[index] : media[0];
  return item?.posterUrl ?? null;
}

/**
 * Which media a product screen should open on, ported from the engine's PDP slider.
 *
 * Tapping a card's image means "show me the video", so that intent wins when a video
 * exists. Otherwise it deliberately falls back to the first *image* rather than index 0,
 * because a product whose media starts with a video should not autoplay on arrival.
 */
export function selectInitialMediaIndex(media: ProductMediaItem[], playVideo: boolean): number {
  if (media.length === 0) return 0;

  const videoIndex = findFirstVideoIndex(media);
  if (videoIndex < 0) return 0;
  if (playVideo) return videoIndex;

  const imageIndex = findFirstImageIndex(media);
  return imageIndex >= 0 ? imageIndex : 0;
}
