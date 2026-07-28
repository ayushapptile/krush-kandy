import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useIsFocused } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Share,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/icon-button';
import { useAccount } from '@/features/account';
import { useCart } from '@/features/cart';
import {
  BuySheet,
  ClipPage,
  CLIPS,
  CommentsSheet,
  type Clip,
  type ClipComment,
} from '@/features/clips';
import { useWaitlist } from '@/features/waitlist';
import { captureError } from '@/lib/log';
import { Colors } from '@/theme';

export default function ClipsScreen() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  /**
   * Playback is gated on this as well as the scroll position, otherwise the clip carries on
   * behind whatever you moved to. Focus propagates from the parent navigator, so it covers
   * switching tabs *and* pushing a screen (cart, product) over the tabs — but not the buy or
   * comments sheets, which are modals inside this screen and should leave the clip running.
   */
  const isFocused = useIsFocused();
  const { cart, addItem } = useCart();
  const { isWaitlisted, add: addToWaitlist } = useWaitlist();
  const { isLoggedIn, signIn, name } = useAccount();

  const [activeIndex, setActiveIndex] = useState(0);
  // Mute is a feed-level setting, as production treats it — not per clip.
  const [muted, setMuted] = useState(true);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [buyProduct, setBuyProduct] = useState<Clip['product'] | null>(null);
  const [commentsClipId, setCommentsClipId] = useState<string | null>(null);
  // Comments posted this session, keyed by clip. Local-only — nothing persists them yet.
  const [posted, setPosted] = useState<Record<string, ClipComment[]>>({});
  const pageHeight = height - tabBarHeight;

  const like = useCallback((clipId: string) => {
    setLikedIds((current) => (current.includes(clipId) ? current : [...current, clipId]));
  }, []);

  const commentsFor = useCallback(
    (clipId: string) => {
      const clip = CLIPS.find((candidate) => candidate.id === clipId);
      return [...(clip?.comments ?? []), ...(posted[clipId] ?? [])];
    },
    [posted]
  );

  const postComment = useCallback(
    (body: string) => {
      if (!commentsClipId) return;
      const comment: ClipComment = {
        id: `${commentsClipId}-local-${Date.now()}`,
        author: name ?? 'You',
        body,
      };
      setPosted((current) => ({
        ...current,
        [commentsClipId]: [...(current[commentsClipId] ?? []), comment],
      }));
    },
    [commentsClipId, name]
  );

  // Derived from the offset rather than onViewableItemsChanged: paging is snapped, so this
  // flips exactly once per page and never reports two clips as active mid-scroll.
  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = Math.round(event.nativeEvent.contentOffset.y / pageHeight);
      setActiveIndex((current) => (current === next ? current : next));
    },
    [pageHeight]
  );

  const share = useCallback(async (clip: Clip) => {
    try {
      await Share.share({
        message: `Check out this clip from Krush Kandy!!! ${clip.product.title}`,
      });
    } catch (error) {
      captureError(error, { scope: 'clip-share', clipId: clip.id });
    }
  }, []);

  const addToCart = useCallback(
    async (variantId: string) => {
      setBuyProduct(null);
      try {
        await addItem(variantId);
      } catch (error) {
        captureError(error, { scope: 'clip-add-to-cart', variantId });
      }
    },
    [addItem]
  );

  // Mirrors the PDP: the waitlist needs an account, so sign-in comes first and the sheet
  // stays open so the buyer lands back on the variant they picked.
  const waitlist = useCallback(
    (variantId: string) => {
      if (!isLoggedIn) {
        void signIn();
        return;
      }
      if (!buyProduct) return;
      if (!isWaitlisted(variantId)) {
        addToWaitlist({ variantId, productId: buyProduct.id });
      }
      setBuyProduct(null);
      router.push('/waitlist');
    },
    [addToWaitlist, buyProduct, isLoggedIn, isWaitlisted, signIn]
  );

  return (
    <View className="flex-1 bg-black">
      <FlatList
        data={CLIPS}
        keyExtractor={(clip) => clip.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={pageHeight}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        onScroll={onScroll}
        scrollEventThrottle={16}
        getItemLayout={(_, index) => ({ length: pageHeight, offset: pageHeight * index, index })}
        // Kept small on purpose: each mounted page holds a video player.
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        windowSize={3}
        removeClippedSubviews
        renderItem={({ item, index }) => (
          <ClipPage
            clip={{ ...item, comments: commentsFor(item.id) }}
            height={pageHeight}
            isActive={isFocused && index === activeIndex}
            muted={muted}
            liked={likedIds.includes(item.id)}
            onToggleMute={() => setMuted((current) => !current)}
            onToggleLike={() =>
              setLikedIds((current) =>
                current.includes(item.id)
                  ? current.filter((id) => id !== item.id)
                  : [...current, item.id]
              )
            }
            onLike={() => like(item.id)}
            onComments={() => setCommentsClipId(item.id)}
            onShare={() => void share(item)}
            onBuy={() => setBuyProduct(item.product)}
          />
        )}
      />

      {/* Overlaid rather than in a header, so the video runs full-bleed behind it. */}
      <View
        pointerEvents="box-none"
        className="absolute right-[12px] items-end"
        style={{ top: insets.top + 8 }}
      >
        <View className="h-[48px] w-[48px] items-center justify-center rounded-full bg-white">
          <IconButton
            name="cart-outline"
            accessibilityLabel="Cart"
            color={Colors.ink}
            badge={cart.totalQuantity}
            onPress={() => router.push('/cart')}
          />
        </View>
      </View>

      <BuySheet
        product={buyProduct}
        onClose={() => setBuyProduct(null)}
        onAddToCart={(variantId) => void addToCart(variantId)}
        onAddToWaitlist={waitlist}
      />

      <CommentsSheet
        visible={commentsClipId !== null}
        comments={commentsClipId ? commentsFor(commentsClipId) : []}
        authorName={name}
        onClose={() => setCommentsClipId(null)}
        onSubmit={postComment}
      />
    </View>
  );
}
