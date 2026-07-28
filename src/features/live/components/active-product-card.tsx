import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { CatalogProduct } from '@/features/catalog';
import { formatMoney } from '@/lib/format';
import { Colors } from '@/theme';

const CARD_BG = 'rgba(0,0,0,0.45)';
const THUMB_WIDTH = 66;
const THUMB_HEIGHT = 92;

type Props = {
  product: CatalogProduct;
  isFavorite: boolean;
  onOpen: () => void;
  onToggleFavorite: () => void;
  onShare: () => void;
};

/**
 * The product the host is featuring right now. Sits directly under the header.
 *
 * The whole card opens the buy sheet — image, title and price included — so the Buy pill is an
 * affordance rather than the only target. Favourite and share stay their own Pressables; nested
 * ones win the touch, so they do not open the sheet.
 */
export function ActiveProductCard({
  product,
  isFavorite,
  onOpen,
  onToggleFavorite,
  onShare,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View ${product.title}`}
      onPress={onOpen}
      className="mx-3 flex-row items-center rounded-[12px] p-2 active:opacity-90"
      style={{ backgroundColor: CARD_BG }}
    >
      <View
        style={{ width: THUMB_WIDTH, height: THUMB_HEIGHT }}
        className="overflow-hidden rounded-[8px] bg-surface"
      >
        {product.imageUrl && (
          <Image
            source={{ uri: product.imageUrl }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        )}
        {/* Buy sits on the image, as in the design, so the CTA travels with the thumbnail. */}
        <View className="absolute bottom-0 left-0 right-0 items-center bg-white py-1">
          <Text className="font-sans-bold text-[13px] text-ink">Buy</Text>
        </View>
      </View>

      {/* `pointerEvents="none"`: on iOS a Text becomes the touch responder, so tapping the title
          or price did nothing while the rest of the card opened the sheet. */}
      <View className="flex-1 px-3" pointerEvents="none">
        <Text numberOfLines={2} className="font-sans-medium text-[15px] leading-[20px] text-white">
          {product.title}
        </Text>
        <Text className="mt-1 font-sans-semibold text-[15px] text-white">
          {formatMoney(product.price, product.currencyCode)}
        </Text>
      </View>

      <View className="flex-row gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
          onPress={onToggleFavorite}
          hitSlop={4}
          className="h-9 w-9 items-center justify-center rounded-[8px] bg-white active:opacity-90"
        >
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={19}
            color={isFavorite ? Colors.brand : Colors.ink}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Share ${product.title}`}
          onPress={onShare}
          hitSlop={4}
          className="h-9 w-9 items-center justify-center rounded-[8px] bg-white active:opacity-90"
        >
          <Ionicons name="share-outline" size={19} color={Colors.ink} />
        </Pressable>
      </View>
    </Pressable>
  );
}
