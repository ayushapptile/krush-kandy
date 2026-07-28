import clipsJson from '@/features/clips/clips.json';
import type { Clip } from '@/features/clips/types';
import { formatMoney } from '@/lib/format';
import { parseDescription } from '@/store/api/mappers/description';

type RawClip = (typeof clipsJson)['clips'][number];

/**
 * The Clips feed is a static file for now — ten Shopify products from the staging store that
 * carry portrait video media. Production sources these from CommentSold PopClips; nothing on
 * our side serves them yet (Apptile's `isClip: true` feed is still empty), so the shape here
 * is deliberately close to what a real endpoint would return.
 *
 * Mapped once at module scope rather than per render: the file never changes, and
 * `parseDescription` walks HTML for every product.
 */
function toClip(raw: RawClip): Clip {
  const product = raw.product;
  return {
    id: raw.id,
    videoUrl: raw.videoUrl,
    posterUrl: raw.posterUrl,
    likes: raw.likes,
    comments: raw.comments,
    product: {
      id: product.id,
      handle: product.handle,
      title: product.title,
      vendor: product.vendor,
      price: formatMoney(product.price, product.currencyCode),
      compareAtPrice: product.compareAtPrice
        ? formatMoney(product.compareAtPrice, product.currencyCode)
        : null,
      description: parseDescription(product.descriptionHtml),
      images: product.images,
      options: product.options,
      variants: product.variants,
    },
  };
}

export const CLIPS: Clip[] = clipsJson.clips.map(toClip);
