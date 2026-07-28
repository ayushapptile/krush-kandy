import { PixelRatio } from 'react-native';

/** Shopify serves originals ~1400px wide; a card needs ~600px. Cap for the PDP slider. */
const MAX_WIDTH = 1600;

/**
 * Appends Shopify's CDN `width` transform, sized for the device's pixel density.
 * Measured on staging: a 1365x2048 original is 178 kB, the same image at width=540 is
 * 58 kB. `format=webp` is ignored by the CDN, so width is the only lever that matters.
 */
export function sizedImageUrl(url: string | null | undefined, displayWidth: number): string | null {
  if (!url) return null;

  const pixels = Math.min(MAX_WIDTH, PixelRatio.getPixelSizeForLayoutSize(displayWidth));
  if (!Number.isFinite(pixels) || pixels <= 0) return url;

  return `${url}${url.includes('?') ? '&' : '?'}width=${Math.round(pixels)}`;
}
