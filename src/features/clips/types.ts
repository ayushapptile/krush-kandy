import type { DescriptionBlock } from '@/store/api/mappers/description';
import type { ProductOption, ProductVariant } from '@/store/api/mappers/media.mapper';

/**
 * Deliberately reuses the PDP's option/variant types rather than defining its own: the buy
 * sheet renders `VariantSelector` and `ProductDescription` unchanged, and those already
 * derive per-combination stock from `variants`.
 */
export type ClipProduct = {
  id: string;
  handle: string;
  title: string;
  vendor: string;
  /** Formatted for display, e.g. "$64.90". */
  price: string;
  compareAtPrice: string | null;
  description: DescriptionBlock[];
  images: string[];
  /** Empty for single-variant products, which show no selectors. */
  options: ProductOption[];
  variants: ProductVariant[];
};

/**
 * Flat by design. Production's sheet has a per-comment "Reply" that scopes the composer to a
 * thread; that is left out here until there is a backend to hang replies off.
 */
export type ClipComment = {
  id: string;
  author: string;
  body: string;
};

export type Clip = {
  id: string;
  videoUrl: string;
  posterUrl: string | null;
  likes: number;
  /** The rail's count is this array's length, so the two can never disagree. */
  comments: ClipComment[];
  product: ClipProduct;
};
