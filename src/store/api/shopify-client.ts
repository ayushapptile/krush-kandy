import { createStorefrontApiClient } from '@shopify/storefront-api-client';

import { Env } from '@/lib/env';

/**
 * Official Shopify Storefront client. Handles API-version validation, retries and error
 * normalisation, which we were otherwise doing (or not doing) by hand.
 */
export const storefrontClient = createStorefrontApiClient({
  storeDomain: `https://${Env.shopify.storeDomain}`,
  apiVersion: Env.shopify.apiVersion,
  publicAccessToken: Env.shopify.storefrontToken,
  clientName: 'fpstaging-mobile',
  retries: 2,
});
