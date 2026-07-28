import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import { getAccessToken } from '@/features/account/session';
import { customerAccountUrls } from '@/lib/env';

/**
 * Client for Shopify's Customer Account API — a different host *and* a different schema from
 * the Storefront API, so it cannot share `shopifyApi`. Storefront auth is a public token in
 * `X-Shopify-Storefront-Access-Token`; this one is a per-customer OAuth token.
 *
 * The token goes in `Authorization` **bare**, with no `Bearer` prefix: that is what this API
 * expects, unlike most OAuth-protected APIs.
 */
export const customerAccountBaseQuery = fetchBaseQuery({
  baseUrl: customerAccountUrls.graphql,
  method: 'POST',
  prepareHeaders: async (headers) => {
    const token = await getAccessToken();
    if (token) headers.set('Authorization', token);
    headers.set('Content-Type', 'application/json');
    return headers;
  },
});
