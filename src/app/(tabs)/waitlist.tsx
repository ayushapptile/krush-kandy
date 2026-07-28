import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { SectionHeader } from '@/components/ui/section-header';
import { Text } from '@/components/ui/text';
import { AddToCartSheet, useCart, useCheckout } from '@/features/cart';
import { useFavorites } from '@/features/favorites';
import { AppHeader } from '@/features/storefront';
import { useWaitlist } from '@/features/waitlist';
import { WaitlistCard } from '@/features/waitlist/components/waitlist-card';
import { captureError } from '@/lib/log';
import type { WaitlistItem } from '@/store/api/mappers/waitlist.mapper';
import { useGetWaitlistVariantsQuery } from '@/store/api/shopify.api';
import { Colors } from '@/theme';

const COLUMNS = 2;

type Row = { item: WaitlistItem; addedAt: string } | null;

/**
 * Same two-column grid, media behaviour and star as Home and Favorites, on production's
 * richer waitlist card. Its header swaps search for the notifications bell.
 *
 * Rows resolve variants rather than products: a waitlist entry is for one size/colour, and
 * whether it can be pre-authorised is decided per variant.
 */
export default function WaitlistScreen() {
  const { entries, remove } = useWaitlist();
  const { favoriteIds, toggle: toggleFavorite } = useFavorites();
  const { addItem, isMutating } = useCart();
  const { openCheckout } = useCheckout();
  const [sheetItem, setSheetItem] = useState<WaitlistItem | null>(null);

  const variantIds = useMemo(() => entries.map((entry) => entry.variantId), [entries]);
  const { data: items = [], isLoading } = useGetWaitlistVariantsQuery(variantIds, {
    skip: variantIds.length === 0,
  });

  /**
   * Joined on entry order so the newest stays first, dropping entries whose variant no longer
   * resolves — `nodes()` returns null for a deleted one, the same trap that made Favorites
   * claim "2 saved" over an empty grid. Padded with nulls so a lone card in the last row
   * stays one column wide, matching ProductGrid.
   */
  const rows = useMemo<Row[]>(() => {
    const byId = new Map(items.map((item) => [item.variantId, item]));
    const joined: Row[] = entries
      .map((entry) => {
        const item = byId.get(entry.variantId);
        return item ? { item, addedAt: entry.addedAt } : null;
      })
      .filter((row): row is { item: WaitlistItem; addedAt: string } => row !== null);

    const remainder = joined.length % COLUMNS;
    if (remainder === 0) return joined;
    return [...joined, ...Array.from({ length: COLUMNS - remainder }, () => null)];
  }, [entries, items]);

  const count = rows.filter(Boolean).length;
  const showEmptyState = !isLoading && count === 0;

  function openProduct(item: WaitlistItem, { playVideo }: { playVideo: boolean }) {
    router.push({
      pathname: '/product/[handle]',
      params: { handle: item.productHandle, ...(playVideo ? { playVideo: '1' } : {}) },
    });
  }

  /**
   * Pre-authorising is just adding to cart on the selling plan — the deferred balance is what
   * makes checkout authorise rather than capture. Matches the production app's own CTA, which
   * calls addToCart with `sellingPlanAllocations[0].sellingPlan.id`.
   */
  async function preauthorize(item: WaitlistItem) {
    if (!item.sellingPlan) return;
    try {
      await addItem(item.variantId, 1, item.sellingPlan.id);
      setSheetItem(item);
    } catch (error) {
      captureError(error, { scope: 'waitlist-preauthorize' });
    }
  }

  return (
    <View className="flex-1 bg-white">
      <AppHeader />

      {showEmptyState ? (
        // Copy is production's, verbatim.
        <EmptyState
          title="There's nothing in your waitlist."
          message="If a product is unavailable, you can add it to your waitlist and be notified when it's restocked."
          actionLabel="Explore Products"
          onAction={() => router.replace('/')}
        />
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={Colors.brand} />
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row, index) => row?.item.variantId ?? `spacer-${index}`}
          numColumns={COLUMNS}
          columnWrapperClassName="items-start gap-[8px] px-[16px] pb-[16px]"
          contentContainerClassName="pb-6"
          ListHeaderComponent={
            <SectionHeader
              title="Waitlist"
              action={<Text className="text-sm text-muted">{count} waiting</Text>}
            />
          }
          renderItem={({ item: row }) =>
            row === null ? (
              <View className="flex-1" />
            ) : (
              <WaitlistCard
                item={row.item}
                addedAt={row.addedAt}
                isFavorite={favoriteIds.includes(row.item.productId)}
                isBusy={isMutating}
                onPress={openProduct}
                onToggleFavorite={(waitlisted) => toggleFavorite(waitlisted.productId)}
                onRemove={remove}
                onPreauthorize={preauthorize}
              />
            )
          }
        />
      )}

      <AddToCartSheet
        visible={!!sheetItem}
        title={sheetItem?.productTitle ?? ''}
        price={sheetItem?.price ?? '0'}
        currencyCode={sheetItem?.currencyCode ?? 'USD'}
        imageUrl={sheetItem?.imageUrl ?? null}
        onClose={() => setSheetItem(null)}
        onCheckout={() => {
          setSheetItem(null);
          void openCheckout();
        }}
      />
    </View>
  );
}
