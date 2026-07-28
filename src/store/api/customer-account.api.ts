import { createApi } from '@reduxjs/toolkit/query/react';

import { captureError } from '@/lib/log';
import { customerAccountBaseQuery } from '@/store/api/customer-account-client';
import {
  EMPTY_CART_ASSIST_STATE,
  toCartAssistState,
  type CartAssistState,
  type RawCartAssistMetafields,
} from '@/store/api/mappers/cart-assist.mapper';
import { toCustomer, type Customer, type RawCustomer } from '@/store/api/mappers/customer.mapper';
import {
  toOrderDetail,
  type OrderDetail,
  type RawOrderDetail,
} from '@/store/api/mappers/order-detail.mapper';
import {
  toOrderHistory,
  type OrderHistory,
  type RawOrderHistory,
} from '@/store/api/mappers/order.mapper';
import {
  CART_ASSIST_IDENTIFIERS,
  CART_ASSIST_METAFIELDS,
} from '@/store/api/queries/cart-assist.query';
import { CUSTOMER_UPDATE } from '@/store/api/queries/customer-update.query';
import { CUSTOMER_QUERY } from '@/store/api/queries/customer.query';
import {
  EMAIL_MARKETING_SUBSCRIBE,
  EMAIL_MARKETING_UNSUBSCRIBE,
} from '@/store/api/queries/email-marketing.graphql';
import { LATEST_ORDER } from '@/store/api/queries/latest-order.query';
import { ORDER_DETAIL } from '@/store/api/queries/order-detail.query';
import { ORDER_HISTORY } from '@/store/api/queries/order-history.query';

export type CustomerUpdateInput = { firstName?: string; lastName?: string };

type RawCustomerUpdate = {
  data?: {
    customerUpdate?: { userErrors?: { field?: string[]; message: string }[] } | null;
  } | null;
  errors?: { message: string }[];
};

type MarketingPayload = { userErrors?: { message: string }[] } | null;

type RawMarketingUpdate = {
  data?: {
    customerEmailMarketingSubscribe?: MarketingPayload;
    customerEmailMarketingUnsubscribe?: MarketingPayload;
  } | null;
  errors?: { message: string }[];
};

type RawLatestOrder = {
  data?: {
    customer?: {
      orders?: {
        edges?: { node?: { number?: string | number | null } | null }[] | null;
      } | null;
    } | null;
  } | null;
  errors?: { message: string }[];
};

export const customerAccountApi = createApi({
  reducerPath: 'customerAccountApi',
  baseQuery: customerAccountBaseQuery,
  tagTypes: ['Customer', 'CartAssist', 'Orders'],
  endpoints: (build) => ({
    getCustomer: build.query<Customer | null, void>({
      query: () => ({ url: '', body: { query: CUSTOMER_QUERY } }),
      // GraphQL returns errors alongside a 200, so a failed auth would otherwise look like a
      // customer with no data rather than a failure.
      transformResponse: (response: RawCustomer) => {
        if (response.errors?.length) throw new Error(response.errors[0].message);
        return toCustomer(response);
      },
      providesTags: ['Customer'],
    }),

    /**
     * Deliberately forgiving, unlike `getCustomer`: the confirmation screen is correct
     * without an order number, so a schema mismatch here should degrade to "no number
     * shown" rather than surface an error over a successful purchase.
     */
    getLatestOrderNumber: build.query<string | null, void>({
      query: () => ({ url: '', body: { query: LATEST_ORDER } }),
      transformResponse: (response: RawLatestOrder) => {
        if (response.errors?.length) return null;
        const number = response.data?.customer?.orders?.edges?.[0]?.node?.number;
        return number == null ? null : String(number);
      },
    }),

    // Strict like getCustomer: the list is the whole screen, so an auth or schema failure
    // must surface as the error state rather than read as an empty order history.
    getOrderHistory: build.query<OrderHistory, void>({
      query: () => ({ url: '', body: { query: ORDER_HISTORY, variables: { first: 20 } } }),
      transformResponse: (response: RawOrderHistory) => {
        if (response.errors?.length) throw new Error(response.errors[0].message);
        return toOrderHistory(response);
      },
      providesTags: ['Orders'],
    }),

    // Strict for the same reason as getOrderHistory — the detail is the whole screen.
    getOrderDetail: build.query<OrderDetail | null, string>({
      query: (id) => ({ url: '', body: { query: ORDER_DETAIL, variables: { id } } }),
      transformResponse: (response: RawOrderDetail) => {
        if (response.errors?.length) throw new Error(response.errors[0].message);
        return toOrderDetail(response);
      },
      providesTags: ['Orders'],
    }),

    // Strict, unlike the order lookup: a save that silently failed would be worse than an
    // error, so both transport and userErrors throw.
    updateCustomer: build.mutation<void, CustomerUpdateInput>({
      query: (input) => ({ url: '', body: { query: CUSTOMER_UPDATE, variables: { input } } }),
      transformResponse: (response: RawCustomerUpdate) => {
        const message =
          response.errors?.[0]?.message ?? response.data?.customerUpdate?.userErrors?.[0]?.message;
        if (message) throw new Error(message);
      },
      invalidatesTags: ['Customer'],
    }),

    /**
     * The Cart Assist pointer. Forgiving on purpose: if the metafield definition is not
     * exposed to the Customer Account API this query errors, and the right behaviour then is
     * for Cart Assist to fall back to reporting the local cart upwards rather than for the
     * app to show an error over a perfectly usable cart.
     */
    getCartAssistState: build.query<CartAssistState, void>({
      query: () => ({
        url: '',
        body: {
          query: CART_ASSIST_METAFIELDS,
          variables: { identifiers: CART_ASSIST_IDENTIFIERS },
        },
      }),
      transformResponse: (response: RawCartAssistMetafields) => {
        if (response.errors?.length) {
          captureError(new Error(response.errors[0].message), { scope: 'cart-assist-metafields' });
          return EMPTY_CART_ASSIST_STATE;
        }
        return toCartAssistState(response);
      },
      providesTags: ['CartAssist'],
    }),

    /**
     * One endpoint for both directions — the mutations take no arguments, so the desired
     * state selects which document to send. Strict about errors for the same reason as
     * `updateCustomer`: a consent change that silently failed is a compliance problem.
     */
    setEmailMarketing: build.mutation<void, boolean>({
      query: (subscribe) => ({
        url: '',
        body: { query: subscribe ? EMAIL_MARKETING_SUBSCRIBE : EMAIL_MARKETING_UNSUBSCRIBE },
      }),
      transformResponse: (response: RawMarketingUpdate) => {
        const payload =
          response.data?.customerEmailMarketingSubscribe ??
          response.data?.customerEmailMarketingUnsubscribe;
        const message = response.errors?.[0]?.message ?? payload?.userErrors?.[0]?.message;
        if (message) throw new Error(message);
      },
      invalidatesTags: ['Customer'],
    }),
  }),
});

export const {
  useGetCustomerQuery,
  useGetCartAssistStateQuery,
  useGetLatestOrderNumberQuery,
  useGetOrderDetailQuery,
  useGetOrderHistoryQuery,
  useUpdateCustomerMutation,
  useSetEmailMarketingMutation,
} = customerAccountApi;
