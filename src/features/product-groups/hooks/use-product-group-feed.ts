import { useCallback, useMemo, useState } from 'react';

import type { CatalogFeed } from '@/features/catalog/feed';
import { deriveFilters, matchesFilters, type ShopifyFilter } from '@/features/catalog/filters';
import {
  productGroupsApi,
  useGetPushedProductIdsQuery,
} from '@/features/product-groups/api/product-groups.api';
import { shopifyApi, useGetProductsByIdsQuery } from '@/store/api/shopify.api';
import { useAppDispatch } from '@/store/hooks';

const PAGE_SIZE = 10;

type Options = {
  pageSize?: number;
  enabled?: boolean;
  /** Shopify filter `input` JSON strings, applied client-side. */
  appliedFilters?: string[];
};

/**
 * Resolves the pushed product IDs into products, a page at a time. The query arg is the
 * visible window rather than a single page, so growing it re-uses one cache entry per size.
 */
export function useProductGroupFeed({
  pageSize = PAGE_SIZE,
  enabled = true,
  appliedFilters = [],
}: Options = {}): CatalogFeed & { filters: ShopifyFilter[] } {
  const dispatch = useAppDispatch();

  const {
    data: productIds = [],
    isLoading: isLoadingIds,
    isFetching: isFetchingIds,
    error: idsError,
  } = useGetPushedProductIdsQuery(undefined, { skip: !enabled });

  const [visibleCount, setVisibleCount] = useState(pageSize);

  const visibleIds = useMemo(() => productIds.slice(0, visibleCount), [productIds, visibleCount]);

  const {
    data: allProducts = [],
    isFetching: isFetchingProducts,
    error: productsError,
  } = useGetProductsByIdsQuery(visibleIds, { skip: !enabled || visibleIds.length === 0 });

  // Derived from the loaded page, not the whole group — see the note in the return value.
  const filters = useMemo(() => deriveFilters(allProducts), [allProducts]);
  const products = useMemo(
    () => allProducts.filter((product) => matchesFilters(product, appliedFilters)),
    [allProducts, appliedFilters]
  );

  const hasMore = visibleCount < productIds.length;

  const loadMore = useCallback(() => {
    if (isFetchingProducts) return;
    setVisibleCount((current) => Math.min(current + pageSize, productIds.length));
  }, [isFetchingProducts, pageSize, productIds.length]);

  /**
   * Invalidating tags rather than calling refetch(): refetch() is bound to the current
   * window arg, so resetting visibleCount in the same tick would refetch the old window
   * and then serve the reset window from cache. Invalidation marks every cached entry, so
   * the window that mounts after the reset refetches too.
   */
  const refresh = useCallback(() => {
    setVisibleCount(pageSize);
    dispatch(productGroupsApi.util.invalidateTags(['ProductGroup']));
    dispatch(shopifyApi.util.invalidateTags(['Product']));
  }, [dispatch, pageSize]);

  return {
    products,
    totalCount: productIds.length,
    hasMore,
    loadMore,
    refresh,
    isLoading:
      isLoadingIds || (visibleIds.length > 0 && products.length === 0 && isFetchingProducts),
    // Pull-to-refresh always refetches the ID list; pagination never does, so this flag
    // tracks the gesture without also firing during loadMore.
    isRefreshing: isFetchingIds && !isLoadingIds,
    isPaginating: isFetchingProducts && products.length > 0,
    error: idsError ?? productsError,
    isEmpty: !isLoadingIds && productIds.length === 0,
    filters,
  };
}
