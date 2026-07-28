import type { CatalogProduct } from '@/features/catalog/types';

/** Uniform shape every catalog feed returns, so screens don't care about the source. */
export type CatalogFeed = {
  products: CatalogProduct[];
  totalCount: number;
  hasMore: boolean;
  loadMore: () => void;
  refresh: () => void;
  isLoading: boolean;
  isRefreshing: boolean;
  isPaginating: boolean;
  error: unknown;
  isEmpty: boolean;
};

export const EMPTY_FEED: CatalogFeed = {
  products: [],
  totalCount: 0,
  hasMore: false,
  loadMore: () => {},
  refresh: () => {},
  isLoading: false,
  isRefreshing: false,
  isPaginating: false,
  error: undefined,
  isEmpty: true,
};
