import Constants from 'expo-constants';

type Extra = {
  apiUrl?: string;
  environment?: string;
  shopifyStoreDomain?: string;
  shopifyStorefrontToken?: string;
  shopifyApiVersion?: string;
  apptileAppId?: string;
  productGroupsCdnUrl?: string;
  apptileCompanyId?: string;
  liveSellingApiUrl?: string;
  shopifyShopId?: string;
  shopifyCustomerAccountClientId?: string;
  cartAssistApiUrl?: string;
  cartAssistMergeApiUrl?: string;
  cartAssistEnabled?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;
const environment = extra.environment ?? 'development';
const isProduction = environment === 'production';

function read(key: keyof Extra, fallback: string): string {
  const value = extra[key];
  if (!value) {
    if (isProduction) {
      throw new Error(
        `Missing app config value "${key}" — set it in .env before a production build`
      );
    }
    return fallback;
  }
  return value;
}

export const Env = {
  environment,
  isProduction,
  apiUrl: read('apiUrl', 'http://localhost:3000'),
  shopify: {
    storeDomain: read('shopifyStoreDomain', ''),
    storefrontToken: read('shopifyStorefrontToken', ''),
    apiVersion: extra.shopifyApiVersion ?? '2026-07',
  },
  apptileAppId: read('apptileAppId', ''),
  productGroupsCdnUrl: extra.productGroupsCdnUrl ?? 'https://cdn.apptile.io/product-groups/',
  liveSelling: {
    apiUrl: extra.liveSellingApiUrl ?? 'https://live-selling.apptile.io',
    /** Apptile calls this the "brand id"; it is the only credential the plugin API takes. */
    companyId: read('apptileCompanyId', ''),
  },
  /**
   * New customer accounts. Every URL below is derived from the shop id, which is also what
   * makes the OAuth redirect scheme store-specific.
   */
  customerAccount: {
    shopId: read('shopifyShopId', ''),
    clientId: read('shopifyCustomerAccountClientId', ''),
  },
  /**
   * Cart Assist — the shared cart between this app and whoever is helping the shopper
   * (a support agent on the Apptile dashboard, or the same shopper on the web store).
   * Both hosts are Apptile's; `apptileAppId` is the only credential they take.
   */
  cartAssist: {
    apiUrl: extra.cartAssistApiUrl ?? 'https://api.apptile.io/shopify-app-proxy/cart-sync',
    /** A separate Cloud Run service, not a path on the API above. */
    mergeApiUrl:
      extra.cartAssistMergeApiUrl ?? 'https://apptile-carthold-merge-638743550702.us-east4.run.app',
    enabled: extra.cartAssistEnabled !== 'false',
  },
} as const;

export const shopifyStorefrontUrl = `https://${Env.shopify.storeDomain}/api/${Env.shopify.apiVersion}/graphql.json`;

const customerAuthBase = `https://shopify.com/authentication/${Env.customerAccount.shopId}`;

export const customerAccountUrls = {
  authorization: `${customerAuthBase}/oauth/authorize`,
  token: `${customerAuthBase}/oauth/token`,
  logout: `${customerAuthBase}/logout`,
  graphql: `https://shopify.com/${Env.customerAccount.shopId}/account/customer/api/${Env.shopify.apiVersion}/graphql`,
  /** Shopify allows only this scheme for a public mobile client. */
  redirectUri: `shop.${Env.customerAccount.shopId}.app://callback`,
} as const;
