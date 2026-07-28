import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import type { ClipProduct } from '@/features/clips/types';
import { useFavorites } from '@/features/favorites';
import { ProductDescription, VariantOutOfStock, VariantSelector } from '@/features/pdp';
import {
  findVariant,
  initialSelection,
  isWaitlist,
  type OptionSelection,
} from '@/features/pdp/variants';
import { Colors } from '@/theme';

const GALLERY_HEIGHT = 180;
const GALLERY_RATIO = 3 / 4;

type Props = {
  product: ClipProduct | null;
  onClose: () => void;
  onAddToCart: (variantId: string) => void;
  onAddToWaitlist: (variantId: string) => void;
};

/**
 * Production's clip "Buy" sheet, which is a compact PDP rather than a checkout: variant
 * chips with per-combination stock, the full description, and an image gallery, over a
 * pinned footer holding favourite / price / Add to Cart. The video keeps playing behind it.
 */
export function BuySheet({ product, onClose, onAddToCart, onAddToWaitlist }: Props) {
  const insets = useSafeAreaInsets();
  const { isFavorite, toggle } = useFavorites();
  const [selection, setSelection] = useState<OptionSelection>({});

  // Reset per product: reopening on a different clip must not inherit the last selection.
  useEffect(() => {
    setSelection(product ? initialSelection(product.variants) : {});
  }, [product]);

  const variant = useMemo(
    () => (product ? findVariant(product.variants, selection) : null),
    [product, selection]
  );

  if (!product) return null;

  const soldOut = isWaitlist(variant);
  const favorite = isFavorite(product.id);

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="flex-1"
          onPress={onClose}
        />

        {/* Fixed half-screen rather than content-sized: the sheet should sit at the same
            height for every product, and the body scrolls inside it. */}
        <View className="h-[50%] rounded-t-[16px] bg-white">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={8}
            onPress={onClose}
            className="absolute right-[12px] top-[12px] z-10 h-[36px] w-[36px] items-center justify-center rounded-full bg-surface active:opacity-70"
          >
            <Ionicons name="close" size={22} color={Colors.ink} />
          </Pressable>

          <ScrollView
            className="flex-1"
            contentContainerClassName="pb-[16px]"
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
          >
            <View className="flex-row items-center gap-[12px] px-[16px] pb-[16px] pt-[20px] pr-[56px]">
              <Image
                source={product.images[0] ? { uri: product.images[0] } : undefined}
                style={{ width: 64, height: 80, borderRadius: 6 }}
                contentFit="cover"
                transition={120}
              />
              <Text className="flex-1 text-xl font-sans-semibold leading-[26px] text-ink">
                {product.title}
              </Text>
            </View>

            <View className="px-[16px]">
              <VariantSelector
                options={product.options}
                variants={product.variants}
                selection={selection}
                onSelect={(name, value) =>
                  setSelection((current) => ({ ...current, [name]: value }))
                }
              />
            </View>

            <View className="gap-[12px] px-[16px] pt-[20px]">
              <ProductDescription blocks={product.description} />
              {!!product.vendor && (
                <Text className="text-base text-ink">
                  <Text className="font-sans-bold">Brand: </Text>
                  {product.vendor}
                </Text>
              )}
            </View>

            {/* A strip of cards rather than full-width pages: inside a half-height sheet a
                paged gallery would fill it entirely and push the copy out of view. */}
            {product.images.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-[8px] px-[16px] pt-[20px]"
              >
                {product.images.map((url, index) => (
                  <Image
                    key={url}
                    source={{ uri: url }}
                    accessibilityLabel={`Product image ${index + 1}`}
                    style={{
                      width: GALLERY_HEIGHT * GALLERY_RATIO,
                      height: GALLERY_HEIGHT,
                      borderRadius: 8,
                    }}
                    contentFit="cover"
                    transition={120}
                  />
                ))}
              </ScrollView>
            )}
          </ScrollView>

          {/* Sold-out combinations swap the whole footer for the waitlist, as the PDP does —
              production drops the price rather than showing a disabled Add to Cart. */}
          {soldOut ? (
            <View className="border-t border-line" style={{ paddingBottom: insets.bottom || 12 }}>
              <VariantOutOfStock onAddToWaitlist={() => variant && onAddToWaitlist(variant.id)} />
            </View>
          ) : (
            <View
              className="border-t border-line px-[16px] pt-[12px]"
              style={{ paddingBottom: insets.bottom || 12 }}
            >
              <View className="flex-row items-center justify-between pb-[12px]">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={favorite ? 'Remove from favorites' : 'Add to favorites'}
                  hitSlop={8}
                  onPress={() => toggle(product.id)}
                  className="active:opacity-60"
                >
                  <Ionicons
                    name={favorite ? 'star' : 'star-outline'}
                    size={30}
                    color={Colors.brand}
                  />
                </Pressable>
                <View className="flex-row items-baseline gap-[8px]">
                  {product.compareAtPrice && (
                    <Text className="text-base text-muted line-through">
                      {product.compareAtPrice}
                    </Text>
                  )}
                  <Text className="text-2xl font-sans-bold text-ink">{product.price}</Text>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add to Cart"
                onPress={() => variant && onAddToCart(variant.id)}
                className="h-[52px] flex-row items-center justify-center gap-[8px] rounded-full border border-brand active:opacity-70"
              >
                <Ionicons name="cart-outline" size={22} color={Colors.brand} />
                <Text className="text-base font-sans-semibold text-brand">Add to Cart</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
