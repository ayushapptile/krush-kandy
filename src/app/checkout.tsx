import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from 'react-native-webview';

import { Text } from '@/components/ui/text';
import { useCart } from '@/features/cart';
import { useCartAssistCheckedOut } from '@/features/cart/cart-assist';
import { isOrderPlacedUrl } from '@/features/cart/checkout-url';
import { useAppDispatch } from '@/store/hooks';
import { clearCart } from '@/store/slices/cart.slice';
import { Colors } from '@/theme';

/** Grep the device log for this to read the whole navigation trail of a checkout. */
const NAV_LOG_TAG = '[checkout-nav]';

/**
 * Functional, not diagnostic. `onNavigationStateChange` only reports main-frame document
 * loads, and a captured checkout showed the success page arriving as a `replaceState` —
 * reported natively only as a late `loading=false`, never a `loading=true`. Patching history
 * gives us the transition directly, so detection does not depend on Shopify continuing to
 * emit a native event for it.
 */
const URL_PROBE = `
(function() {
  if (window.__navProbe) return true;
  window.__navProbe = true;
  var post = function(kind) {
    try {
      window.ReactNativeWebView.postMessage(JSON.stringify({ kind: kind, url: location.href }));
    } catch (e) {}
  };
  ['pushState', 'replaceState'].forEach(function(name) {
    var original = history[name];
    history[name] = function() {
      var result = original.apply(this, arguments);
      post(name);
      return result;
    };
  });
  window.addEventListener('popstate', function() { post('popstate'); });
  window.addEventListener('hashchange', function() { post('hashchange'); });
  post('load');
})();
true;
`;

/**
 * Shopify's hosted checkout in a WebView. Shopify owns payments, shipping and taxes —
 * re-implementing that natively would mean handling card data ourselves.
 *
 * The signed-in buyer shows up in checkout because the cart carries `buyerIdentity.customer`,
 * set before we navigate here — not because of any cookie or SSO handshake. A captured
 * checkout showed `sso=silent` failing outright (`error=login_required` on every attempt), so
 * it is not used; `sharedCookiesEnabled` is kept only so the session that does exist is
 * visible to Shopify's own scripts.
 */
export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { cart } = useCart();
  const markCheckedOut = useCartAssistCheckedOut();
  const [isLoading, setIsLoading] = useState(true);
  const hasHandledRef = useRef(false);

  const url = cart.checkoutUrl;

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  /**
   * Swaps Shopify's thank-you page for ours. `replace` rather than `push`, so back cannot
   * return to a spent checkout.
   *
   * Guarded by a ref because the success URL arrives several times over: as a replaceState, a
   * pushState, and a couple of native loading=false events (see the captured trail).
   */
  const onOrderPlaced = useCallback(
    (url: string) => {
      if (hasHandledRef.current || !isOrderPlacedUrl(url)) return;
      hasHandledRef.current = true;
      if (__DEV__) console.log(`${NAV_LOG_TAG} MATCHED order-placed:`, url);
      // Not awaited: the shopper's confirmation must not wait on a side-channel. Apptile
      // records the cart as spent so the shopper's other devices drop it instead of
      // resurrecting a cart that is now an order.
      void markCheckedOut(cart.id);
      dispatch(clearCart());
      router.replace('/order-confirmed');
    },
    [cart.id, dispatch, markCheckedOut]
  );

  const handleNavigation = useCallback(
    (event: WebViewNavigation) => {
      if (__DEV__) {
        console.log(`${NAV_LOG_TAG} native loading=${event.loading}`, event.url);
      }
      onOrderPlaced(event.url);
    },
    [onOrderPlaced]
  );

  // The injected probe's channel. Same matching as the native path, so a step reached only by
  // pushState still clears the cart.
  const handleProbeMessage = useCallback(
    (event: WebViewMessageEvent) => {
      let payload: { kind?: string; url?: string };
      try {
        payload = JSON.parse(event.nativeEvent.data);
      } catch {
        return;
      }
      if (!payload.url) return;
      if (__DEV__) console.log(`${NAV_LOG_TAG} probe ${payload.kind}`, payload.url);
      onOrderPlaced(payload.url);
    },
    [onOrderPlaced]
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <View className="flex-row items-center gap-[8px] px-[12px] py-[8px]">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close checkout"
            hitSlop={8}
            onPress={close}
            className="h-[40px] w-[40px] items-center justify-center active:opacity-60"
          >
            <Ionicons name="close" size={24} color={Colors.ink} />
          </Pressable>
          <Text className="text-lg font-sans-semibold text-ink">Checkout</Text>
          <View className="ml-auto flex-row items-center gap-[6px] pr-[8px]">
            <Ionicons name="lock-closed" size={14} color={Colors.muted} />
            <Text className="text-xs text-muted">Secure</Text>
          </View>
        </View>

        <View className="h-[1px] bg-line" />

        {url ? (
          <View className="flex-1">
            <WebView
              source={{ uri: url }}
              onNavigationStateChange={handleNavigation}
              onMessage={handleProbeMessage}
              injectedJavaScript={URL_PROBE}
              onLoadEnd={() => setIsLoading(false)}
              sharedCookiesEnabled
              thirdPartyCookiesEnabled
              startInLoadingState
            />
            {isLoading && (
              <View className="absolute inset-0 items-center justify-center bg-white">
                <ActivityIndicator color={Colors.brand} />
              </View>
            )}
          </View>
        ) : (
          <View className="flex-1 items-center justify-center p-[24px]">
            <Text className="text-base text-muted">Your cart is empty.</Text>
          </View>
        )}
      </View>
    </>
  );
}
