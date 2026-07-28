import type { ClipProduct } from '@/features/clips';
import { formatMoney } from '@/lib/format';
import type { ProductDetail } from '@/store/api/mappers/media.mapper';

/**
 * Feeds the clips `BuySheet` from a Storefront product.
 *
 * The sheet was written against the clips fixture type, but it is a general compact PDP —
 * variant chips, description, gallery, favourite/price/add-to-cart footer — so live reuses it
 * rather than growing a second one that drifts. Only the shape differs: prices arrive raw here
 * and images live under `media`.
 */
export function toBuySheetProduct(detail: ProductDetail): ClipProduct {
  return {
    id: detail.id,
    handle: detail.handle,
    title: detail.title,
    // Not selected by `getProductDetail`; the sheet hides the line when it is empty.
    vendor: '',
    price: formatMoney(detail.price, detail.currencyCode),
    compareAtPrice: detail.compareAtPrice
      ? formatMoney(detail.compareAtPrice, detail.currencyCode)
      : null,
    description: detail.description,
    images: detail.media.map((item) => item.posterUrl).filter((url): url is string => !!url),
    options: detail.options,
    variants: detail.variants,
  };
}
