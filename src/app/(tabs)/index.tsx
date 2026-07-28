import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { SectionHeader } from '@/components/ui/section-header';
import { Text } from '@/components/ui/text';
import { TopTabs } from '@/components/ui/top-tabs';
import { useCartAssistOnFocus } from '@/features/cart/cart-assist';
import { ProductGrid, useCatalogFeed, type CatalogProduct } from '@/features/catalog';
import {
  CollectionShortcuts,
  DEFAULT_TAB_ID,
  HOME_TABS,
  PortraitBannerCarousel,
} from '@/features/collections';
import { useFavorites } from '@/features/favorites';
import {
  LiveBanner,
  LiveSaleCard,
  LiveVideoSurface,
  useLiveSession,
  useOngoingLive,
} from '@/features/live';
import { ReplayCarousel, useReplays } from '@/features/replays';
import {
  AnnouncementBar,
  AppHeader,
  SearchPill,
  SocialFooter,
  Testimonials,
  UspStrip,
} from '@/features/storefront';
import { Colors } from '@/theme';

const ANNOUNCEMENT = 'FREE SHIPPING on orders over $50!  New arrivals daily!';

// The Home landing shows a preview of New Arrivals; the full list is behind "View All".
const HOME_PREVIEW_LIMIT = 8;

export default function HomeScreen() {
  // The header's cart badge is the shopper's only cart count, so it should reflect anything
  // the web store or a support agent changed while they were away.
  useCartAssistOnFocus();
  const [activeTabId, setActiveTabId] = useState(DEFAULT_TAB_ID);
  const { favoriteIds, toggle } = useFavorites();

  const activeTab = useMemo(
    () => HOME_TABS.find((tab) => tab.id === activeTabId) ?? HOME_TABS[0],
    [activeTabId]
  );

  // The first tab is the merchandised landing; its grid is the New Arrivals collection with a
  // rich header (shortcuts, live, past streams). Collection tabs open straight onto their grid.
  const isHome = activeTab.source === 'product-groups';
  const { replays } = useReplays({ enabled: isHome });
  const { stream: liveStream, bannerVisible, dismissBanner } = useOngoingLive();
  const liveSession = useLiveSession();

  function openLive() {
    router.push({ pathname: '/live/[streamId]', params: { streamId: 'ongoing' } });
  }

  // On Home, the grid shows New Arrivals (a real collection) rather than the product-groups
  // CDN feed, so the landing has products even before any "push to app" group exists.
  const homeTab = useMemo(
    () => HOME_TABS.find((tab) => tab.id === 'new-arrivals') ?? activeTab,
    [activeTab]
  );
  const feed = useCatalogFeed(isHome ? homeTab : activeTab);
  const { products, hasMore, loadMore, refresh, isLoading, isRefreshing, isPaginating, error } =
    feed;

  // On Home the grid is a capped preview with no infinite scroll — "View All" opens the
  // full collection. Collection tabs keep the complete, paginating list.
  const displayedProducts = isHome ? products.slice(0, HOME_PREVIEW_LIMIT) : products;
  const onEndReached = isHome ? undefined : hasMore ? loadMore : undefined;

  const openProduct = useCallback(
    (product: CatalogProduct, { playVideo }: { playVideo: boolean }) => {
      router.push({
        pathname: '/product/[handle]',
        params: { handle: product.handle, ...(playVideo ? { playVideo: '1' } : {}) },
      });
    },
    []
  );

  const homeHeader = (
    <>
      <SearchPill />
      <SectionHeader title="Shop by Collection" />
      <CollectionShortcuts />
      {liveStream && (
        <>
          <SectionHeader title="Live Now" />
          <View className="px-[16px]">
            <LiveSaleCard
              stream={liveStream}
              viewerCount={liveSession.viewerCount}
              videoSurface={<LiveVideoSurface muted />}
              startedAtIso={
                liveStream.startedAtMs ? new Date(liveStream.startedAtMs).toISOString() : null
              }
              onPress={openLive}
            />
          </View>
        </>
      )}
      <ReplayCarousel
        title="Past Streams"
        replays={replays}
        onReplayPress={(replay) =>
          router.push({ pathname: '/replay/[feedId]', params: { feedId: replay.id } })
        }
      />
      <PortraitBannerCarousel />
      <SectionHeader
        title="New Arrivals"
        action={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View all New Arrivals"
            onPress={() =>
              router.push({
                pathname: '/collection/[handle]',
                params: { handle: 'new-arrivals' },
              })
            }
            className="active:opacity-60"
          >
            <Text className="text-sm font-sans-semibold text-brand">View All</Text>
          </Pressable>
        }
      />
    </>
  );

  return (
    <View className="flex-1 bg-white">
      <AppHeader />
      <AnnouncementBar message={ANNOUNCEMENT} />
      <TopTabs tabs={HOME_TABS} activeId={activeTab.id} onChange={setActiveTabId} />

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={Colors.brand} />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center gap-3 p-6">
          <Text className="text-base text-muted">Couldn&apos;t load products</Text>
          <Pressable
            className="rounded-lg bg-brand px-6 py-2.5 active:opacity-80"
            onPress={refresh}
          >
            <Text className="text-base font-sans-semibold text-white">Retry</Text>
          </Pressable>
        </View>
      ) : (
        <ProductGrid
          // Remount on tab change so scroll position and the grid reset together.
          key={activeTab.id}
          products={displayedProducts}
          onProductPress={openProduct}
          favoriteIds={favoriteIds}
          onToggleFavorite={(product) => toggle(product.id)}
          refreshing={isRefreshing}
          onRefresh={refresh}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.4}
          ListHeaderComponent={isHome ? homeHeader : <SectionHeader title={activeTab.label} />}
          ListEmptyComponent={
            <View className="items-center p-8">
              <Text className="text-base text-muted">Nothing here yet.</Text>
            </View>
          }
          ListFooterComponent={
            isHome ? (
              <View className="pt-[8px]">
                <SectionHeader title="What Our Customers Say" />
                <Testimonials />
                <UspStrip />
                <SocialFooter />
              </View>
            ) : isPaginating ? (
              <View className="py-4">
                <ActivityIndicator color={Colors.brand} />
              </View>
            ) : null
          }
        />
      )}

      {bannerVisible && (
        <View className="absolute bottom-2 left-0 right-0">
          <LiveBanner onPress={openLive} onDismiss={dismissBanner} />
        </View>
      )}
    </View>
  );
}
