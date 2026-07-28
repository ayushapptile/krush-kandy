import type { CatalogFeed } from '@/features/catalog/feed';
import { toProductFilters, type ShopifyFilter } from '@/features/catalog/filters';
import type { HomeTab } from '@/features/collections/home-tabs';
import { useCollectionFeed } from '@/features/collections/hooks/use-collection-feed';
import { useProductGroupFeed } from '@/features/product-groups/hooks/use-product-group-feed';

/**
 * Picks the feed for the active tab. Both hooks always run — the inactive one skips its
 * request — because hooks can't be called conditionally.
 */
export function useCatalogFeed(
  tab: HomeTab,
  selectedInputs: string[] = []
): CatalogFeed & { filters: ShopifyFilter[] } {
  const isProductGroups = tab.source === 'product-groups';

  const productGroupFeed = useProductGroupFeed({
    enabled: isProductGroups,
    appliedFilters: selectedInputs,
  });
  const collectionFeed = useCollectionFeed(
    tab.source === 'collection' ? tab.handle : null,
    toProductFilters(selectedInputs)
  );

  // Collections filter server-side via Shopify; the CDN feed derives its filters from the
  // loaded products and filters client-side. Both speak the same `input` JSON strings.
  return isProductGroups ? productGroupFeed : collectionFeed;
}
