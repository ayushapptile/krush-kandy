import type { BaseQueryFn } from '@reduxjs/toolkit/query';

import { storefrontClient } from '@/store/api/shopify-client';

export type StorefrontQueryArgs = {
  document: string;
  variables?: Record<string, unknown>;
};

export type StorefrontError = {
  status?: number;
  message: string;
  graphQLErrors?: unknown;
};

/**
 * RTK Query baseQuery over the official Storefront client. Keeps the same
 * `{ document, variables }` arg shape the endpoints already use.
 *
 * Note the client resolves rather than throws on GraphQL errors, so they arrive in
 * `errors` alongside a 200 — they must be converted or failures look like successes.
 */
export const storefrontBaseQuery: BaseQueryFn<
  StorefrontQueryArgs,
  unknown,
  StorefrontError
> = async ({ document, variables }) => {
  try {
    const { data, errors } = await storefrontClient.request(document, { variables });

    if (errors) {
      return {
        error: {
          status: errors.networkStatusCode,
          message: errors.message ?? 'Storefront request failed',
          graphQLErrors: errors.graphQLErrors,
        },
      };
    }

    return { data };
  } catch (error) {
    return {
      error: { message: error instanceof Error ? error.message : 'Storefront request failed' },
    };
  }
};
