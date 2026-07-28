import type { ExpoConfig } from 'expo/config';

const shopId = process.env.SHOPIFY_SHOP_ID;

/**
 * `fpstaging` is ours, for deep links. `shop.<shopId>.app` is Shopify's, and is the only
 * scheme its OAuth accepts as a redirect for a public mobile client — the admin rejects
 * anything else with "Redirect uri scheme is not supported for this application type".
 * It embeds the shop id, so it differs per store and must come from the environment.
 */
const schemes = ['fpstaging', ...(shopId ? [`shop.${shopId}.app`] : [])];

const config: ExpoConfig = {
  name: 'fpstaging',
  slug: 'fpstaging',
  version: '1.0.2',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: schemes,
  userInterfaceStyle: 'automatic',
  ios: {
    // No `icon` override: the Icon Composer bundle that used to sit here was the Expo template's
    // art, and a layered `.icon` can only be authored in Icon Composer, not generated from the
    // flat brand PNG. Falling through to the top-level `icon` gives the correct icon at the cost
    // of the iOS 26 tinted/layered variants — restore an override once a real bundle exists.
    supportsTablet: true,
    // Required explicitly: prebuild cannot write back into a dynamic app.config.ts, so it
    // refuses to guess. Kept identical to `android.package` so one id covers both stores,
    // and distinct from the production app's `com.freckledpoppy.android`.
    bundleIdentifier: 'com.freckledpoppy.staging',
    infoPlist: {
      // The Zego engine links the camera and microphone APIs whether or not we call them, and
      // App Store validation rejects the upload (ITMS-90683) on the linked symbols alone. We
      // only ever play remote streams — see `startPlayingStream` in live-stream-service.ts,
      // there is no publish path — so neither permission is ever actually requested at runtime.
      NSCameraUsageDescription:
        'Krush Kandy uses the camera only if you choose to appear on video during a live shopping event. Watching a live stream does not use your camera.',
      NSMicrophoneUsageDescription:
        'Krush Kandy uses the microphone only if you choose to speak during a live shopping event. Watching a live stream does not use your microphone.',
    },
  },
  android: {
    package: 'com.freckledpoppy.staging',
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        // The brand splash is a full-bleed poster, not a centered logo, so it needs the
        // edge-to-edge imageset: `enableFullScreenImage_legacy` pins the image to all four edges
        // and `cover` makes it aspect-fill. Without the flag the whole poster renders shrunk to
        // `imageWidth` in the middle of `backgroundColor`. Android 12+ cannot do full-bleed at
        // all — its system splash is a solid colour plus a masked centre icon — so the colour
        // below is what Android actually shows.
        backgroundColor: '#0E4677',
        image: './assets/images/splash.png',
        resizeMode: 'cover',
        enableFullScreenImage_legacy: true,
      },
    ],
    'expo-secure-store',
    [
      'expo-build-properties',
      {
        android: {
          // Zego publishes im.zego:express-video only in its own Maven repo; without this
          // Gradle can't resolve zego-express-engine-reactnative's native dependency.
          extraMavenRepos: ['https://storage.zego.im/maven'],
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    // `eas init` cannot write this back into a dynamic config, so it is pasted in by hand —
    // same reason `ios.bundleIdentifier` is explicit above.
    eas: { projectId: '6eb18063-f6da-4f6c-bcab-adbef32c615e' },
    apiUrl: process.env.API_URL,
    environment: process.env.APP_ENV ?? 'development',
    shopifyStoreDomain: process.env.SHOPIFY_STORE_DOMAIN,
    shopifyStorefrontToken: process.env.SHOPIFY_STOREFRONT_TOKEN,
    shopifyApiVersion: process.env.SHOPIFY_API_VERSION ?? '2026-07',
    apptileAppId: process.env.APPTILE_APP_ID,
    productGroupsCdnUrl:
      process.env.PRODUCT_GROUPS_CDN_URL ?? 'https://cdn.apptile.io/product-groups/',
    apptileCompanyId: process.env.APPTILE_COMPANY_ID,
    liveSellingApiUrl: process.env.LIVE_SELLING_API_URL ?? 'https://live-selling.apptile.io',
    shopifyShopId: shopId,
    shopifyCustomerAccountClientId: process.env.SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID,
    cartAssistApiUrl:
      process.env.CART_ASSIST_API_URL ?? 'https://api.apptile.io/shopify-app-proxy/cart-sync',
    cartAssistMergeApiUrl:
      process.env.CART_ASSIST_MERGE_API_URL ??
      'https://apptile-carthold-merge-638743550702.us-east4.run.app',
    cartAssistEnabled: process.env.CART_ASSIST_ENABLED ?? 'true',
  },
};

export default config;
