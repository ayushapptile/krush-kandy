import { useCallback, useEffect, useState } from 'react';

import type { CatalogFeed } from '@/features/catalog/feed';
import type { ShopifyFilter } from '@/features/catalog/filters';
import { shopifyApi, useGetCollectionProductsQuery } from '@/store/api/shopify.api';
import { useAppDispatch } from '@/store/hooks';

const PAGE_SIZE = 10;

/**
 * Grows `first` rather than using cursors — same window approach as the product-group feed,
 * which keeps one cache entry per page size and one uniform feed shape for the screens.
 */
export function useCollectionFeed(
  handle: string | null,
  appliedFilters: Record<string, unknown>[] = [],
  pageSize: number = PAGE_SIZE
): CatalogFeed & { filters: ShopifyFilter[]; title: string } {
  const dispatch = useAppDispatch();
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const filterKey = JSON.stringify(appliedFilters);

  // A new filter set is a new result set — start from page one.
  useEffect(() => {
    setVisibleCount(pageSize);
  }, [filterKey, pageSize]);

  const { data, isLoading, isFetching, error } = useGetCollectionProductsQuery(
    { handle: handle ?? '', first: visibleCount, filters: appliedFilters },
    { skip: !handle }
  );

  const products = data?.products ?? [];

  const loadMore = useCallback(() => {
    if (isFetching || !data?.hasNextPage) return;
    setVisibleCount((current) => current + pageSize);
  }, [data?.hasNextPage, isFetching, pageSize]);

  const refresh = useCallback(() => {
    setVisibleCount(pageSize);
    dispatch(shopifyApi.util.invalidateTags(['Product']));
  }, [dispatch, pageSize]);

  return {
    products,
    totalCount: products.length,
    hasMore: data?.hasNextPage ?? false,
    loadMore,
    refresh,
    isLoading: isLoading,
    isRefreshing: isFetching && products.length > 0 && visibleCount === pageSize,
    isPaginating: isFetching && products.length > 0 && visibleCount > pageSize,
    error,
    isEmpty: !isLoading && products.length === 0,
    filters: data?.filters ?? [],
    // Empty while loading; screens that show it in a header should tolerate that rather
    // than fall back to the handle, which is slugged.
    title: data?.title ?? '',
  };
}
