import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import { Env } from '@/lib/env';

/**
 * Product Assist writes one JSON blob per app to the CDN. "Push to App" creates groups
 * auto-named `Product-Group-<iso>`; "Push to Live" creates user-named groups. Only the
 * former belongs in the app feed, which is why we filter on the prefix.
 */
export const PUSH_TO_APP_PREFIX = 'Product-Group-';

export type ProductGroup = {
  id?: string;
  name: string;
  createdAt: string;
  productIds: string[];
};

function toOrderedProductIds(groups: ProductGroup[]): string[] {
  return [
    ...new Set(
      (Array.isArray(groups) ? groups : [])
        .filter((group) => typeof group.name === 'string')
        .filter((group) => group.name.startsWith(PUSH_TO_APP_PREFIX))
        .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
        .flatMap((group) => group.productIds ?? [])
    ),
  ];
}

export const productGroupsApi = createApi({
  reducerPath: 'productGroupsApi',
  baseQuery: fetchBaseQuery({ baseUrl: Env.productGroupsCdnUrl }),
  tagTypes: ['ProductGroup'],
  endpoints: (build) => ({
    getPushedProductIds: build.query<string[], string | void>({
      query: (appId) => `${appId || Env.apptileAppId}.json`,
      transformResponse: toOrderedProductIds,
      providesTags: ['ProductGroup'],
    }),

    getProductGroups: build.query<ProductGroup[], string | void>({
      query: (appId) => `${appId || Env.apptileAppId}.json`,
      transformResponse: (groups: ProductGroup[]) => (Array.isArray(groups) ? groups : []),
      providesTags: ['ProductGroup'],
    }),
  }),
});

export const { useGetPushedProductIdsQuery, useGetProductGroupsQuery } = productGroupsApi;
