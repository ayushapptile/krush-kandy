export { FilterSheet } from '@/features/catalog/components/filter-sheet';
export {
  chipFilters,
  findInStockValue,
  toProductFilters,
  type ShopifyFilter,
} from '@/features/catalog/filters';
export { ProductCard } from '@/features/catalog/components/product-card';
export { ProductGrid } from '@/features/catalog/components/product-grid';
export { SearchHeader } from '@/features/catalog/components/search-header';
export { EMPTY_FEED, type CatalogFeed } from '@/features/catalog/feed';
export {
  findFirstImageIndex,
  findFirstImageUrl,
  findFirstVideoIndex,
  hasVideoContentType,
  isVideoContentType,
  isVideoMedia,
  selectInitialMediaIndex,
  type ProductMediaItem,
  type ProductMediaKind,
} from '@/features/catalog/media';
export { useCatalogFeed } from '@/features/catalog/hooks/use-catalog-feed';
export { useSearchFeed } from '@/features/catalog/hooks/use-search-feed';
export { hasDiscount, type CatalogProduct } from '@/features/catalog/types';
