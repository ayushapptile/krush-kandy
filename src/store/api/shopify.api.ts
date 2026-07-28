import { createApi } from '@reduxjs/toolkit/query/react';

import type { ShopifyFilter } from '@/features/catalog/filters';
import type { CatalogProduct } from '@/features/catalog/types';
import { toCart, type Cart, type RawCart } from '@/store/api/mappers/cart.mapper';
import {
  toProductDetail,
  toProductMedia,
  type ProductDetail,
  type ProductMedia,
  type RawProductDetail,
  type RawProductMedia,
} from '@/store/api/mappers/media.mapper';
import {
  toCatalogProduct,
  toCatalogProducts,
  type RawCollectionProducts,
  type RawProduct,
  type RawProductSearch,
  type RawProductsByIds,
  type RawStorefrontOverview,
} from '@/store/api/mappers/product.mapper';
import {
  toWaitlistItems,
  type RawWaitlistVariants,
  type WaitlistItem,
} from '@/store/api/mappers/waitlist.mapper';
import {
  CART_BUYER_IDENTITY_UPDATE,
  CART_CREATE,
  CART_LINES_ADD,
  CART_LINES_REMOVE,
  CART_LINES_UPDATE,
  CART_QUERY,
} from '@/store/api/queries/cart.graphql';
import { COLLECTION_PRODUCTS } from '@/store/api/queries/collection-products.query';
import { PRODUCT_DETAIL } from '@/store/api/queries/product-detail.query';
import { PRODUCT_MEDIA } from '@/store/api/queries/product-media.query';
import { PRODUCTS_BY_IDS } from '@/store/api/queries/products-by-ids.query';
import { SEARCH_PRODUCTS } from '@/store/api/queries/search-products.query';
import { STOREFRONT_OVERVIEW } from '@/store/api/queries/storefront-overview.query';
import { WAITLIST_VARIANTS } from '@/store/api/queries/waitlist-variants.query';
import { storefrontBaseQuery } from '@/store/api/storefront-base-query';

export type StorefrontOverview = {
  shopName: string;
  currencyCode: string;
  products: CatalogProduct[];
};

export type CartLineInput = { merchandiseId: string; quantity: number; sellingPlanId?: string };
export type CartBuyerIdentity = { customerAccessToken?: string; email?: string };
export type CartLineUpdate = { id: string; quantity: number };

export type CollectionProducts = {
  handle: string;
  title: string;
  products: CatalogProduct[];
  hasNextPage: boolean;
  filters: ShopifyFilter[];
};

export type ProductSearch = {
  products: CatalogProduct[];
  /** Every match, not just the loaded window — this is what the results header counts. */
  totalCount: number;
  hasNextPage: boolean;
  filters: ShopifyFilter[];
};

export const shopifyApi = createApi({
  reducerPath: 'shopifyApi',
  baseQuery: storefrontBaseQuery,
  tagTypes: ['Product', 'Cart'],
  endpoints: (build) => ({
    getStorefrontOverview: build.query<StorefrontOverview, number | void>({
      query: (first) => ({
        document: STOREFRONT_OVERVIEW,
        variables: { first: first ?? 10 },
      }),
      transformResponse: (response: RawStorefrontOverview): StorefrontOverview => ({
        shopName: response.shop.name,
        currencyCode: response.shop.paymentSettings.currencyCode,
        products: response.products.nodes.map(toCatalogProduct),
      }),
      providesTags: ['Product'],
    }),

    // nodes() preserves request order and returns null for anything unpublished.
    getProductsByIds: build.query<CatalogProduct[], string[]>({
      query: (ids) => ({ document: PRODUCTS_BY_IDS, variables: { ids } }),
      transformResponse: (response: RawProductsByIds): CatalogProduct[] =>
        toCatalogProducts(response.nodes),
      providesTags: ['Product'],
    }),

    // Variant-level, unlike getProductsByIds: pre-order eligibility is a per-variant fact.
    getWaitlistVariants: build.query<WaitlistItem[], string[]>({
      query: (ids) => ({ document: WAITLIST_VARIANTS, variables: { ids } }),
      transformResponse: (response: RawWaitlistVariants) => toWaitlistItems(response),
      providesTags: ['Product'],
    }),

    getCollectionProducts: build.query<
      CollectionProducts,
      { handle: string; first: number; filters?: Record<string, unknown>[] }
    >({
      query: ({ handle, first, filters }) => ({
        document: COLLECTION_PRODUCTS,
        variables: { handle, first, filters: filters?.length ? filters : undefined },
      }),
      transformResponse: (response: RawCollectionProducts, _meta, arg): CollectionProducts => ({
        handle: response.collection?.handle ?? arg.handle,
        title: response.collection?.title ?? '',
        products: (response.collection?.products.nodes ?? []).map(toCatalogProduct),
        hasNextPage: response.collection?.products.pageInfo.hasNextPage ?? false,
        filters: response.collection?.products.filters ?? [],
      }),
      providesTags: ['Product'],
    }),

    searchProducts: build.query<
      ProductSearch,
      { query: string; first: number; filters?: Record<string, unknown>[] }
    >({
      query: ({ query, first, filters }) => ({
        document: SEARCH_PRODUCTS,
        variables: { query, first, productFilters: filters?.length ? filters : undefined },
      }),
      transformResponse: (response: RawProductSearch): ProductSearch => ({
        // Narrowed on `id` rather than cast: a union member that is not a Product arrives
        // as an empty object and would otherwise map to a card with no title or price.
        products: response.search.nodes
          .filter((node): node is RawProduct => 'id' in node)
          .map(toCatalogProduct),
        totalCount: response.search.totalCount,
        hasNextPage: response.search.pageInfo.hasNextPage,
        filters: response.search.productFilters ?? [],
      }),
      providesTags: ['Product'],
    }),

    getProductMedia: build.query<ProductMedia, string>({
      query: (handle) => ({ document: PRODUCT_MEDIA, variables: { handle } }),
      transformResponse: (response: RawProductMedia, _meta, handle) =>
        toProductMedia(response, handle),
      providesTags: ['Product'],
    }),

    getProductDetail: build.query<ProductDetail, string>({
      query: (handle) => ({ document: PRODUCT_DETAIL, variables: { handle } }),
      transformResponse: (response: RawProductDetail, _meta, handle) =>
        toProductDetail(response, handle),
      providesTags: ['Product'],
    }),

    getCart: build.query<Cart, string>({
      query: (id) => ({ document: CART_QUERY, variables: { id } }),
      transformResponse: (response: { cart: RawCart }) => toCart(response.cart),
      providesTags: ['Cart'],
    }),

    createCart: build.mutation<Cart, CartLineInput[]>({
      query: (lines) => ({ document: CART_CREATE, variables: { lines } }),
      transformResponse: (response: { cartCreate: { cart: RawCart } }) =>
        toCart(response.cartCreate.cart),
      invalidatesTags: ['Cart'],
    }),

    addCartLines: build.mutation<Cart, { cartId: string; lines: CartLineInput[] }>({
      query: (variables) => ({ document: CART_LINES_ADD, variables }),
      transformResponse: (response: { cartLinesAdd: { cart: RawCart } }) =>
        toCart(response.cartLinesAdd.cart),
      invalidatesTags: ['Cart'],
    }),

    updateCartLines: build.mutation<Cart, { cartId: string; lines: CartLineUpdate[] }>({
      query: (variables) => ({ document: CART_LINES_UPDATE, variables }),
      transformResponse: (response: { cartLinesUpdate: { cart: RawCart } }) =>
        toCart(response.cartLinesUpdate.cart),
      invalidatesTags: ['Cart'],
    }),

    removeCartLines: build.mutation<Cart, { cartId: string; lineIds: string[] }>({
      query: (variables) => ({ document: CART_LINES_REMOVE, variables }),
      transformResponse: (response: { cartLinesRemove: { cart: RawCart } }) =>
        toCart(response.cartLinesRemove.cart),
      invalidatesTags: ['Cart'],
    }),

    updateCartBuyerIdentity: build.mutation<
      Cart,
      { cartId: string; buyerIdentity: CartBuyerIdentity }
    >({
      query: (variables) => ({ document: CART_BUYER_IDENTITY_UPDATE, variables }),
      // A rejected token comes back as a userError beside a 200, so without this a failure
      // to identify the buyer would look like a success and checkout would go out anonymous.
      transformResponse: (response: {
        cartBuyerIdentityUpdate: { cart: RawCart; userErrors?: { message: string }[] };
      }) => {
        const errors = response.cartBuyerIdentityUpdate.userErrors;
        if (errors?.length) throw new Error(errors[0].message);
        return toCart(response.cartBuyerIdentityUpdate.cart);
      },
      invalidatesTags: ['Cart'],
    }),
  }),
});

export const {
  useGetStorefrontOverviewQuery,
  useGetProductsByIdsQuery,
  useGetWaitlistVariantsQuery,
  useGetCollectionProductsQuery,
  useSearchProductsQuery,
  useGetProductMediaQuery,
  useGetProductDetailQuery,
  useGetCartQuery,
  useCreateCartMutation,
  useAddCartLinesMutation,
  useUpdateCartLinesMutation,
  useRemoveCartLinesMutation,
  useUpdateCartBuyerIdentityMutation,
} = shopifyApi;
