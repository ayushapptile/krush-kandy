import { useCallback, useEffect, useState } from 'react';

import type { CatalogFeed } from '@/features/catalog/feed';
import type { ShopifyFilter } from '@/features/catalog/filters';
import { shopifyApi, useSearchProductsQuery } from '@/store/api/shopify.api';
import { useAppDispatch } from '@/store/hooks';

const PAGE_SIZE = 10;

type SearchFeed = CatalogFeed & {
  filters: ShopifyFilter[];
  /** True once a request has been made for the current term and it has settled. */
  hasSearched: boolean;
};

/**
 * Grows `first` rather than paging by cursor, matching `useCollectionFeed` — one cache entry
 * per page size and the same feed shape every grid screen already consumes.
 *
 * `totalCount` here is every match rather than the loaded count, which is what the results
 * header reports; the collection feed has no equivalent and reports the loaded length.
 */
export function useSearchFeed(
  term: string,
  appliedFilters: Record<string, unknown>[] = [],
  pageSize: number = PAGE_SIZE
): SearchFeed {
  const dispatch = useAppDispatch();
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const filterKey = JSON.stringify(appliedFilters);
  const query = term.trim();

  // A new term or filter set is a new result set — start from page one.
  useEffect(() => {
    setVisibleCount(pageSize);
  }, [query, filterKey, pageSize]);

  const { data, isLoading, isFetching, error, isSuccess } = useSearchProductsQuery(
    { query, first: visibleCount, filters: appliedFilters },
    { skip: !query }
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
    totalCount: data?.totalCount ?? 0,
    hasMore: data?.hasNextPage ?? false,
    loadMore,
    refresh,
    isLoading,
    isRefreshing: isFetching && products.length > 0 && visibleCount === pageSize,
    isPaginating: isFetching && products.length > 0 && visibleCount > pageSize,
    error,
    isEmpty: !isLoading && products.length === 0,
    filters: data?.filters ?? [],
    hasSearched: Boolean(query) && isSuccess,
  };
}
