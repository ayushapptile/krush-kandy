import { useEventListener } from 'expo';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAccount } from '@/features/account';
import { useCart } from '@/features/cart';
import type { CatalogProduct } from '@/features/catalog';
import { BuySheet } from '@/features/clips';
import { useFavorites } from '@/features/favorites';
import {
  LiveOverlay,
  LiveShopSheet,
  LiveStatusOverlay,
  REPLAY_CAPABILITIES,
  ReplayControls,
  useReplaySession,
} from '@/features/live';
import { toBuySheetProduct } from '@/features/live/to-buy-sheet-product';
import { useWaitlist } from '@/features/waitlist';
import { captureError } from '@/lib/log';
import {
  useGetReplayProductTimesQuery,
  useGetReplaysQuery,
  useIncrementReplayViewsMutation,
} from '@/store/api/live-selling.api';
import { useGetProductDetailQuery, useGetProductsByIdsQuery } from '@/store/api/shopify.api';

/** How often the playhead is sampled. Product windows are seconds wide, so this is ample. */
const TICK_MS = 500;

/**
 * A recording in the live interface. Same chrome, same shop sheet, same buy sheet — the only
 * differences come from `REPLAY_CAPABILITIES` and the video source.
 */
export default function ReplayScreen() {
  const { feedId } = useLocalSearchParams<{ feedId: string }>();
  const [shopOpen, setShopOpen] = useState(false);
  const [buyHandle, setBuyHandle] = useState<string | null>(null);
  const [positionMs, setPositionMs] = useState(0);
  /** Non-null while the user drags the track, so the product card follows the scrub live. */
  const [scrubMs, setScrubMs] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [hasFinished, setHasFinished] = useState(false);
  const [durationMs, setDurationMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // The list is already cached from Home, and there is no by-id endpoint for a feed.
  const { data, isLoading } = useGetReplaysQuery({ limit: 20 });
  const replay = data?.replays.find((item) => item.id === feedId);

  const { data: segments = [] } = useGetReplayProductTimesQuery(feedId, { skip: !feedId });
  const { data: products = [] } = useGetProductsByIdsQuery(replay?.productIds ?? [], {
    skip: !replay?.productIds.length,
  });

  const player = useVideoPlayer(replay?.videoUrl ?? '', (instance) => {
    instance.loop = false;
  });

  useEventListener(player, 'playToEnd', () => setHasFinished(true));
  useEventListener(player, 'playingChange', ({ isPlaying: playing }) => setIsPlaying(playing));
  // Duration is only known once the source loads, and HLS can revise it.
  useEventListener(player, 'sourceLoad', ({ duration }) => setDurationMs((duration ?? 0) * 1000));

  useEffect(() => {
    if (replay?.videoUrl) player.play();
  }, [player, replay?.videoUrl]);

  // Polled rather than subscribed: expo-video exposes no continuous position event, and the
  // product switch only needs to land within half a second of where the host made it.
  useEffect(() => {
    const timer = setInterval(() => {
      setPositionMs(player.currentTime * 1000);
      // `scrubMs` takes precedence downstream, so the poll can keep running during a drag.
      // A late duration (or one revised by the playlist) would otherwise never reach the track.
      if (player.duration) setDurationMs(player.duration * 1000);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [player]);

  const seekTo = useCallback(
    (ms: number) => {
      const clamped = Math.min(Math.max(0, ms), durationMs || ms);
      player.currentTime = clamped / 1000;
      setPositionMs(clamped);
      setScrubMs(null);
      // Seeking back from the end means it is no longer finished.
      if (clamped < (durationMs || Infinity) - 500) setHasFinished(false);
    },
    [player, durationMs]
  );

  const togglePlay = useCallback(() => {
    if (player.playing) player.pause();
    else player.play();
  }, [player]);

  const applyMuted = useCallback(
    (next: boolean) => {
      setMuted(next);
      player.muted = next;
    },
    [player]
  );

  // While scrubbing, everything downstream — the product card especially — follows the finger
  // rather than the playhead, which only catches up once the seek lands.
  const effectivePositionMs = scrubMs ?? positionMs;

  const session = useReplaySession({
    replay,
    products,
    segments,
    positionMs: effectivePositionMs,
    isLoading,
    hasFinished,
    muted,
    onToggleMuted: applyMuted,
  });

  const [reportView] = useIncrementReplayViewsMutation();
  // Keyed on the id: `transformResponse` rebuilds the replay object on every refetch, which would
  // report a second view without the screen being reopened.
  useEffect(() => {
    if (replay?.id) reportView(replay.id);
  }, [replay?.id, reportView]);

  const { cart, addItem } = useCart();
  const { isFavorite, favoriteIds, toggle } = useFavorites();
  const { isLoggedIn, signIn } = useAccount();
  const { isWaitlisted, add: addToWaitlist } = useWaitlist();

  const { currentData: buyDetail } = useGetProductDetailQuery(buyHandle ?? '', {
    skip: !buyHandle,
  });
  const buyProduct = useMemo(
    () => (buyHandle && buyDetail ? toBuySheetProduct(buyDetail) : null),
    [buyHandle, buyDetail]
  );

  const openProduct = useCallback((product: CatalogProduct) => {
    setShopOpen(false);
    setBuyHandle(product.handle);
  }, []);

  const addToCart = useCallback(
    async (variantId: string) => {
      setBuyHandle(null);
      try {
        await addItem(variantId);
      } catch (error) {
        captureError(error, { at: 'replay.addToCart', variantId });
      }
    },
    [addItem]
  );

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

  return (
    <View className="flex-1 bg-black">
      <Stack.Screen options={{ headerShown: false }} />
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
      />

      <LiveStatusOverlay status={session.status} thumbnailUrl={replay?.thumbnailUrl ?? null} />

      <LiveOverlay
        session={session}
        capabilities={REPLAY_CAPABILITIES}
        cartCount={cart.totalQuantity}
        sending={false}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        onToggleMute={() => applyMuted(!muted)}
        onOpenCart={() => router.push('/cart')}
        onOpenShop={() => setShopOpen(true)}
        onSendComment={() => {}}
        onReact={() => {}}
        isFavorite={!!activeProduct && isFavorite(activeProduct.id)}
        onOpenProduct={() => activeProduct && openProduct(activeProduct)}
        onToggleFavorite={() => activeProduct && toggle(activeProduct.id)}
        onShareProduct={() => {}}
        transportControls={
          <ReplayControls
            positionMs={effectivePositionMs}
            durationMs={durationMs}
            isPlaying={isPlaying}
            onScrub={setScrubMs}
            onSeek={seekTo}
            onSkip={(delta) => seekTo(effectivePositionMs + delta)}
            onTogglePlay={togglePlay}
          />
        }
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
