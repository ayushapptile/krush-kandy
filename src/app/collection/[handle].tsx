import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import { useCart } from '@/features/cart';
import {
  FilterSheet,
  ProductGrid,
  toProductFilters,
  type CatalogProduct,
} from '@/features/catalog';
import { useCollectionFeed } from '@/features/collections/hooks/use-collection-feed';
import { useFavorites } from '@/features/favorites';
import { Colors } from '@/theme';

/** Grid for one collection — where every leaf row of the Shop menu lands. */
export default function CollectionScreen() {
  const insets = useSafeAreaInsets();
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const { cart } = useCart();
  const { favoriteIds, toggle } = useFavorites();
  const [selected, setSelected] = useState<string[]>([]);
  const [filterVisible, setFilterVisible] = useState(false);

  // A different collection is a different result set — carrying filters over would apply a
  // value the new collection may not offer.
  useEffect(() => setSelected([]), [handle]);

  const {
    products,
    title,
    hasMore,
    loadMore,
    refresh,
    isLoading,
    isRefreshing,
    isPaginating,
    error,
    filters,
  } = useCollectionFeed(handle ?? null, toProductFilters(selected));

  const openProduct = useCallback(
    (product: CatalogProduct, { playVideo }: { playVideo: boolean }) => {
      router.push({
        pathname: '/product/[handle]',
        params: { handle: product.handle, ...(playVideo ? { playVideo: '1' } : {}) },
      });
    },
    []
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <View className="flex-row items-center px-[12px] py-[8px]">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/shop'))}
            className="h-[40px] w-[40px] items-center justify-center active:opacity-60"
          >
            <Ionicons name="chevron-back" size={24} color={Colors.ink} />
          </Pressable>
          <Text
            numberOfLines={1}
            className="flex-1 text-center text-lg font-sans-semibold text-ink"
          >
            {title || ' '}
          </Text>
          <IconButton
            name="cart-outline"
            bordered
            accessibilityLabel="Cart"
            badge={cart.totalQuantity}
            onPress={() => router.push('/cart')}
          />
        </View>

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
            products={products}
            favoriteIds={favoriteIds}
            onProductPress={openProduct}
            onToggleFavorite={(product) => toggle(product.id)}
            refreshing={isRefreshing}
            onRefresh={refresh}
            onEndReached={hasMore ? loadMore : undefined}
            onEndReachedThreshold={0.4}
            ListHeaderComponent={
              // Filter only — the loaded-count text read as a total but was really just the
              // size of the current page, so it climbed as you scrolled.
              <View className="flex-row items-center justify-end px-[16px] pb-[8px] pt-[12px]">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Filter products"
                  onPress={() => setFilterVisible(true)}
                  className="h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-control active:opacity-60"
                >
                  <Ionicons name="options-outline" size={22} color={Colors.ink} />
                </Pressable>
              </View>
            }
            ListEmptyComponent={
              <View className="items-center p-8">
                <Text className="text-base text-muted">Nothing here yet.</Text>
              </View>
            }
            ListFooterComponent={
              isPaginating ? (
                <View className="py-4">
                  <ActivityIndicator color={Colors.brand} />
                </View>
              ) : null
            }
          />
        )}
      </View>

      <FilterSheet
        visible={filterVisible}
        filters={filters}
        selected={selected}
        onClose={() => setFilterVisible(false)}
        onApply={(next) => {
          setSelected(next);
          setFilterVisible(false);
        }}
      />
    </>
  );
}
