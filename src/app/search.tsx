import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import {
  FilterSheet,
  ProductGrid,
  SearchHeader,
  toProductFilters,
  useSearchFeed,
  type CatalogProduct,
} from '@/features/catalog';
import { useFavorites } from '@/features/favorites';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { useGetStorefrontOverviewQuery } from '@/store/api/shopify.api';
import { Colors } from '@/theme';

const DEBOUNCE_MS = 350;
const FALLBACK_COUNT = 10;

export default function SearchScreen() {
  const [term, setTerm] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [filterVisible, setFilterVisible] = useState(false);
  const { favoriteIds, toggle } = useFavorites();

  const query = useDebouncedValue(term, DEBOUNCE_MS);
  const trimmed = query.trim();

  // Filter values are specific to a result set — a size that existed for one term may not
  // exist for the next, so carrying them over would silently return nothing.
  useEffect(() => setSelected([]), [trimmed]);

  const {
    products,
    totalCount,
    hasMore,
    loadMore,
    refresh,
    isLoading,
    isPaginating,
    error,
    filters,
  } = useSearchFeed(trimmed, toProductFilters(selected));

  // Only requested to fill production's "check out our products" row under a no-match search.
  const { data: fallback } = useGetStorefrontOverviewQuery(FALLBACK_COUNT, {
    skip: !trimmed || isLoading || products.length > 0,
  });

  const openProduct = useCallback(
    (product: CatalogProduct, { playVideo }: { playVideo: boolean }) => {
      router.push({
        pathname: '/product/[handle]',
        params: { handle: product.handle, ...(playVideo ? { playVideo: '1' } : {}) },
      });
    },
    []
  );

  const gridProps = {
    favoriteIds,
    onProductPress: openProduct,
    onToggleFavorite: (product: CatalogProduct) => toggle(product.id),
  };

  function renderBody() {
    if (!trimmed) {
      return (
        <SearchMessage icon="search-outline" title="Looking for something? Start searching!" />
      );
    }

    if (isLoading) {
      return (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={Colors.brand} />
        </View>
      );
    }

    if (error) {
      return (
        <View className="flex-1 items-center justify-center gap-3 p-6">
          <Text className="text-base text-muted">Couldn&apos;t load results</Text>
          <Pressable
            className="rounded-lg bg-brand px-6 py-2.5 active:opacity-80"
            onPress={refresh}
          >
            <Text className="text-base font-sans-semibold text-white">Retry</Text>
          </Pressable>
        </View>
      );
    }

    if (products.length === 0) {
      return (
        <ProductGrid
          products={fallback?.products ?? []}
          {...gridProps}
          ListHeaderComponent={
            <SearchMessage
              icon="close-circle-outline"
              title={`We couldn’t find any results for "${trimmed}"`}
              subtitle="But don’t worry! Check out our products to discover something new!"
            />
          }
        />
      );
    }

    return (
      <ProductGrid
        products={products}
        {...gridProps}
        onEndReached={hasMore ? loadMore : undefined}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View className="flex-row items-start justify-between px-[16px] pb-[8px] pt-[16px]">
            <View className="flex-1 pr-[12px]">
              <Text className="text-2xl font-sans-bold text-ink">
                Showing Results for &quot;{trimmed}&quot;
              </Text>
              <Text className="pt-[4px] text-base text-muted">found {totalCount} items</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Filter results"
              onPress={() => setFilterVisible(true)}
              className="h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-control active:opacity-60"
            >
              <Ionicons name="options-outline" size={22} color={Colors.ink} />
            </Pressable>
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
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-white">
        <SearchHeader value={term} onChangeText={setTerm} />
        {renderBody()}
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

/** Centred icon, headline and optional subtitle — the shape both search placeholders share. */
function SearchMessage({
  icon,
  title,
  subtitle,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}) {
  return (
    <View className="items-center px-[24px] pb-[24px] pt-[64px]">
      <View className="h-[160px] w-[160px] items-center justify-center rounded-full bg-surface">
        <Ionicons name={icon} size={72} color={Colors.emptyIcon} />
      </View>
      <Text className="pt-[32px] text-center text-2xl font-sans-semibold text-ink">{title}</Text>
      {subtitle && (
        <Text className="pt-[12px] text-center text-base leading-[24px] text-muted">
          {subtitle}
        </Text>
      )}
    </View>
  );
}
