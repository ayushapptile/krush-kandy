import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { useAccount } from '@/features/account';
import { AddToCartSheet, useCart, useCheckout } from '@/features/cart';
import { findFirstImageUrl, selectInitialMediaIndex } from '@/features/catalog/media';
import { useFavorites } from '@/features/favorites';
import {
  AddToCartButton,
  isLowStock,
  PdpOverlayControls,
  ProductDescription,
  ProductMediaSlider,
  VariantOutOfStock,
  VariantSelector,
} from '@/features/pdp';
import {
  findVariant,
  initialSelection,
  isWaitlist,
  type OptionSelection,
} from '@/features/pdp/variants';
import { useWaitlist } from '@/features/waitlist';
import { formatMoney } from '@/lib/format';
import { useGetProductDetailQuery } from '@/store/api/shopify.api';
import { Colors } from '@/theme';

const LOW_STOCK_MESSAGE = 'Hurry! Only a few pieces left.';

// Deep-linking straight to a PDP leaves no history, so back() would fail with
// "GO_BACK was not handled by any navigator". Fall back to Home.
function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function ProductScreen() {
  const insets = useSafeAreaInsets();
  const [selection, setSelection] = useState<OptionSelection | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const { addItem, isMutating } = useCart();
  const { openCheckout } = useCheckout();
  const { isFavorite, toggle } = useFavorites();
  const { isWaitlisted, add: addToWaitlist } = useWaitlist();
  const { isLoggedIn, signIn } = useAccount();
  const { handle, playVideo } = useLocalSearchParams<{ handle: string; playVideo?: string }>();
  const shouldPlayVideo = playVideo === '1';

  const { data, isLoading, error } = useGetProductDetailQuery(handle, { skip: !handle });

  const media = data?.media ?? [];
  const initialIndex = selectInitialMediaIndex(media, shouldPlayVideo);
  const showLowStock = isLowStock(data?.totalInventory ?? null, data?.availableForSale ?? false);

  const variants = useMemo(() => data?.variants ?? [], [data?.variants]);
  // Every option starts on the first purchasable combination, so Add to Cart is
  // actionable without touching the selectors.
  const defaultSelection = useMemo(() => initialSelection(variants), [variants]);
  const activeSelection = selection ?? defaultSelection;
  const activeVariant = findVariant(variants, activeSelection);
  // A product can be purchasable overall while the chosen combination is not. Pre-order is
  // deliberately not surfaced here: production keeps the PDP to "Variant Out Of Stock" +
  // "Add to Waitlist", and pre-authorisation happens on the waitlist card afterwards.
  const variantOutOfStock = !data?.availableForSale || isWaitlist(activeVariant);
  // Production echoes the combination next to the price, e.g. "Your Selection: Ivory / L".
  const selectionLabel = (data?.options ?? [])
    .map((option) => activeSelection[option.name])
    .filter(Boolean)
    .join(' / ');

  async function handleAddToCart() {
    if (!activeVariant) return;
    await addItem(activeVariant.id);
    setSheetVisible(true);
  }

  /**
   * Production adds and then takes the customer straight to the waitlist, where the entry —
   * and its pre-authorise button — is waiting. Add rather than toggle: removal lives on that
   * page, behind the card's trash control.
   */
  function handleAddToWaitlist() {
    if (!isLoggedIn) {
      void signIn();
      return;
    }
    if (!activeVariant || !data) return;
    if (!isWaitlisted(activeVariant.id)) {
      addToWaitlist({ variantId: activeVariant.id, productId: data.id });
    }
    router.push('/waitlist');
  }

  if (isLoading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 items-center justify-center bg-white">
          <ActivityIndicator color={Colors.brand} />
        </View>
      </>
    );
  }

  if (error || !data) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View className="flex-1 items-center justify-center gap-3 bg-white p-6">
          <Text className="text-base text-muted">Couldn&apos;t load this product</Text>
          <Pressable className="rounded-lg bg-brand px-6 py-2.5 active:opacity-80" onPress={goBack}>
            <Text className="text-base font-sans-semibold text-white">Go back</Text>
          </Pressable>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-white">
        <ScrollView
          className="flex-1"
          contentContainerClassName="pb-[24px]"
          showsVerticalScrollIndicator={false}
        >
          {/* Spacer keeps the media clear of the pinned controls. */}
          <View style={{ height: insets.top + 20 }} />

          <ProductMediaSlider
            media={media}
            initialIndex={initialIndex}
            autoPlay={shouldPlayVideo}
          />

          <View className="h-[30px]" />
          <View className="h-[2px] bg-line" />

          <View className="gap-[16px] px-[16px] pt-[20px]">
            <View className="flex-row items-start justify-between gap-[12px]">
              <Text className="flex-1 text-xl leading-7 text-ink">{data.title}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Share"
                className="h-[44px] w-[44px] items-center justify-center rounded-full border border-ink active:opacity-70"
              >
                <Ionicons name="share-outline" size={20} color={Colors.ink} />
              </Pressable>
            </View>

            {showLowStock && <Text className="text-base text-danger">{LOW_STOCK_MESSAGE}</Text>}

            <VariantSelector
              options={data.options}
              variants={data.variants}
              selection={activeSelection}
              onSelect={(optionName, value) =>
                setSelection({ ...activeSelection, [optionName]: value })
              }
            />

            {/* Unclamped: the page scrolls and the footer is pinned, so long copy is
                reachable. Production's own PDP does not scroll — its description is
                simply short enough to fit. */}
            <ProductDescription blocks={data.description} />
          </View>
        </ScrollView>

        {/* Outside the ScrollView so back / favourite / cart never scroll away. */}
        <PdpOverlayControls
          top={insets.top}
          onBack={goBack}
          isFavorite={isFavorite(data.id)}
          onToggleFavorite={() => toggle(data.id)}
        />

        {/* Price and Add to Cart are pinned in production — they never scroll away. */}
        <View
          className="border-t border-line bg-white"
          style={{ paddingBottom: insets.bottom || 16 }}
        >
          {variantOutOfStock ? (
            <VariantOutOfStock onAddToWaitlist={handleAddToWaitlist} />
          ) : (
            <>
              <View className="flex-row items-center justify-between gap-[12px] px-[16px] py-[16px]">
                {!!selectionLabel && (
                  <Text className="flex-1 text-base text-ink">
                    Your Selection: {selectionLabel}
                  </Text>
                )}
                <View className="flex-row items-center gap-[8px]">
                  <Text className="text-2xl font-sans-bold text-ink">
                    {formatMoney(data.price, data.currencyCode)}
                  </Text>
                  {data.compareAtPrice && (
                    <Text className="text-base text-muted line-through">
                      {formatMoney(data.compareAtPrice, data.currencyCode)}
                    </Text>
                  )}
                </View>
              </View>

              <View className="h-[1px] bg-line" />

              <View className="px-[16px] pt-[16px]">
                <AddToCartButton
                  soldOut={!activeVariant}
                  loading={isMutating}
                  onPress={handleAddToCart}
                />
              </View>
            </>
          )}
        </View>
      </View>

      <AddToCartSheet
        visible={sheetVisible}
        title={data.title}
        price={data.price}
        currencyCode={data.currencyCode}
        imageUrl={findFirstImageUrl(media)}
        onClose={() => setSheetVisible(false)}
        onCheckout={() => {
          setSheetVisible(false);
          void openCheckout();
        }}
      />
    </>
  );
}
