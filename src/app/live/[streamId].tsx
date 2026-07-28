import { router, Stack } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Share, View } from 'react-native';

import { useAccount } from '@/features/account';
import { useCart } from '@/features/cart';
import type { CatalogProduct } from '@/features/catalog';
import { BuySheet } from '@/features/clips';
import { useFavorites } from '@/features/favorites';
import { LIVE_CAPABILITIES, LiveVideoSurface, useLiveSession } from '@/features/live';
import { LiveOverlay } from '@/features/live/components/live-overlay';
import { LiveShopSheet } from '@/features/live/components/live-shop-sheet';
import { LiveStatusOverlay } from '@/features/live/components/live-status-overlay';
import { toBuySheetProduct } from '@/features/live/to-buy-sheet-product';
import { useWaitlist } from '@/features/waitlist';
import { Env } from '@/lib/env';
import { captureError } from '@/lib/log';
import { useGetProductDetailQuery } from '@/store/api/shopify.api';

export default function LiveScreen() {
  const [shopOpen, setShopOpen] = useState(false);
  const [sending, setSending] = useState(false);
  /** Handle of the product whose buy sheet is open; the stream keeps playing behind it. */
  const [buyHandle, setBuyHandle] = useState<string | null>(null);

  // The provider owns whichever stream is on air, so this screen consumes rather than joins.
  // `streamId` is kept in the route for deep links and future replay reuse; today anything other
  // than the on-air stream simply shows the ended state.
  const session = useLiveSession();
  const { actions } = session;
  const { cart, addItem } = useCart();
  const { isFavorite, favoriteIds, toggle } = useFavorites();
  const { isLoggedIn, signIn } = useAccount();
  const { isWaitlisted, add: addToWaitlist } = useWaitlist();

  // `currentData`, not `data`: `data` holds the last result for *any* argument, so it outlives
  // both the skip and a switch to another product. With `data` the sheet could not be closed and
  // would flash the previous product when opening a new one.
  const { currentData: buyDetail } = useGetProductDetailQuery(buyHandle ?? '', {
    skip: !buyHandle,
  });
  // Memoised for identity, not cost: the sheet resets its variant selection in an effect keyed on
  // `product`, so rebuilding this object each render snapped every selection back to the first.
  const buyProduct = useMemo(
    () => (buyHandle && buyDetail ? toBuySheetProduct(buyDetail) : null),
    [buyHandle, buyDetail]
  );

  const sendComment = useCallback(
    async (text: string) => {
      setSending(true);
      try {
        await actions.sendComment(text);
      } finally {
        setSending(false);
      }
    },
    [actions]
  );

  // A sheet rather than a route: navigating away would unmount the video, and the whole point of
  // buying during a live is not leaving it.
  const openProduct = useCallback((product: CatalogProduct) => {
    setShopOpen(false);
    setBuyHandle(product.handle);
  }, []);

  const addToCart = useCallback(
    async (variantId: string) => {
      setBuyHandle(null);
      try {
        await addItem(variantId);
        // Tells the room, which is what drives everyone else's "X added to cart" card.
        if (buyProduct) await actions.announceAddToCart(buyProduct.title);
      } catch (error) {
        captureError(error, { at: 'live.addToCart', variantId });
      }
    },
    [addItem, actions, buyProduct]
  );

  // Mirrors clips: the waitlist needs an account, so sign-in comes first and the sheet stays open.
  const waitlist = useCallback(
    (variantId: string) => {
      if (!isLoggedIn) {
        void signIn();
        return;
      }
      if (!buyProduct) return;
      if (!isWaitlisted(variantId)) addToWaitlist({ variantId, productId: buyProduct.id });
      setBuyHandle(null);
    },
    [addToWaitlist, buyProduct, isLoggedIn, isWaitlisted, signIn]
  );

  const activeProduct = session.activeProduct;

  // TODO: this shares an internal `*.myshopify.com` URL, because that is all the config has —
  // `Env.shopify.storeDomain` is the Storefront host, not a shopper-facing domain. The engine
  // shared the product's `onlineStoreUrl`; adding that field to `getProductsByIds` (or reading
  // `shop.primaryDomain`) is the real fix. Note the stream record disagrees too, quoting
  // `fpstaging2.myshopify.com` against the app's `qcpxjp-7i.myshopify.com`.
  const shareActiveProduct = useCallback(async () => {
    if (!activeProduct) return;
    try {
      await Share.share({
        message: `https://${Env.shopify.storeDomain}/products/${activeProduct.handle}`,
      });
    } catch (error) {
      captureError(error, { at: 'live.shareProduct' });
    }
  }, [activeProduct]);

  return (
    <View className="flex-1 bg-black">
      <Stack.Screen options={{ headerShown: false }} />
      <LiveVideoSurface />

      <LiveStatusOverlay
        status={session.status}
        thumbnailUrl={session.stream?.thumbnailUrl ?? null}
      />

      <LiveOverlay
        session={session}
        capabilities={LIVE_CAPABILITIES}
        cartCount={cart.totalQuantity}
        sending={sending}
        // Opened from a deep link there is no history, and `back()` logs an unhandled GO_BACK.
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        onToggleMute={() => actions.setMuted(!session.muted)}
        onOpenCart={() => router.push('/cart')}
        onOpenShop={() => setShopOpen(true)}
        onSendComment={sendComment}
        onReact={(reaction) => actions.sendReaction(reaction.reactionUrl)}
        isFavorite={!!activeProduct && isFavorite(activeProduct.id)}
        onOpenProduct={() => activeProduct && openProduct(activeProduct)}
        onToggleFavorite={() => activeProduct && toggle(activeProduct.id)}
        onShareProduct={shareActiveProduct}
      />

      <LiveShopSheet
        visible={shopOpen}
        products={session.products}
        favoriteIds={favoriteIds}
        activeProductId={activeProduct?.id ?? null}
        onClose={() => setShopOpen(false)}
        onSelect={openProduct}
        onToggleFavorite={(product) => toggle(product.id)}
      />

      <BuySheet
        product={buyProduct}
        onClose={() => setBuyHandle(null)}
        onAddToCart={(variantId) => void addToCart(variantId)}
        onAddToWaitlist={waitlist}
      />
    </View>
  );
}
