import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { hasDiscount, type CatalogProduct } from '@/features/catalog/types';
import { formatMoney } from '@/lib/format';
import { sizedImageUrl } from '@/lib/image';
import { Colors } from '@/theme';

// Production's card star measures 22.3dp wide.
const FAVORITE_SIZE = 22;
// Two columns on a ~400dp screen, so each card image is roughly this wide.
const CARD_IMAGE_WIDTH = 220;

type Props = {
  product: CatalogProduct;
  isFavorite?: boolean;
  /**
   * Pressing the image carries `playVideo: true` so the product screen opens on the video;
   * pressing the title/price carries false. Mirrors the engine's ProductGroups widget.
   */
  onPress?: (product: CatalogProduct, options: { playVideo: boolean }) => void;
  onToggleFavorite?: (product: CatalogProduct) => void;
  /**
   * Short flag over the image's top-left corner, e.g. "LIVE" for the product a host is
   * presenting right now. The card also takes a brand outline so it reads without being read.
   */
  badge?: string;
};

export function ProductCard({
  product,
  isFavorite = false,
  onPress,
  onToggleFavorite,
  badge,
}: Props) {
  const showCompareAt = hasDiscount(product);

  return (
    // Outlined card with the image flush to its edges, matching production.
    // overflow-hidden clips the image to the card radius.
    <View
      className="flex-1 overflow-hidden rounded-[8px] bg-white"
      style={{
        borderWidth: badge ? 2 : 1,
        borderColor: badge ? Colors.brand : Colors.line,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={product.hasVideo ? `${product.title}, play video` : product.title}
        onPress={() => onPress?.(product, { playVideo: true })}
        className="relative active:opacity-70"
      >
        {product.imageUrl ? (
          <Image
            source={{ uri: sizedImageUrl(product.imageUrl, CARD_IMAGE_WIDTH) ?? undefined }}
            accessibilityLabel={product.imageAlt ?? undefined}
            style={{ width: '100%', aspectRatio: 1, backgroundColor: Colors.surface }}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
          />
        ) : (
          <View className="aspect-square w-full bg-surface" />
        )}

        {/* Same pill as the live header, so the viewer has already learned what it means. */}
        {badge && (
          <View
            pointerEvents="none"
            className="absolute left-1.5 top-1.5 flex-row items-center gap-1 rounded-full bg-[#f0323c] py-[3px] pl-[6px] pr-2"
          >
            <View className="h-[5px] w-[5px] rounded-full bg-white" />
            <Text className="font-sans-bold text-[10px] text-white">{badge}</Text>
          </View>
        )}

        {/* Geometry sampled from the production app: circle ~18% of the image width,
            triangle ~33% of the circle, inset ~3% from the bottom-left corner. */}
        {product.hasVideo && (
          <View
            pointerEvents="none"
            className="absolute bottom-1.5 left-1.5 h-[30px] w-[30px] items-center justify-center rounded-full bg-overlay"
          >
            <Ionicons name="play" size={16} color={Colors.white} />
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          hitSlop={8}
          onPress={() => onToggleFavorite?.(product)}
          className="absolute right-2 top-2"
        >
          {/* Production's star is opaque: a white fill sits behind the pink stroke, so the
              photo does not show through the middle. */}
          <Ionicons name="star" size={FAVORITE_SIZE} color={Colors.white} />
          <Ionicons
            name={isFavorite ? 'star' : 'star-outline'}
            size={FAVORITE_SIZE}
            color={Colors.brand}
            style={{ position: 'absolute', top: 0, left: 0 }}
          />
        </Pressable>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={product.title}
        onPress={() => onPress?.(product, { playVideo: false })}
        className="gap-1 p-[8px] active:opacity-70"
      >
        <Text className="text-sm font-sans-medium text-ink" numberOfLines={2}>
          {product.title}
        </Text>

        <View className="flex-row flex-wrap items-center gap-2">
          <Text className="text-sm font-sans-bold text-ink">
            {formatMoney(product.price, product.currencyCode)}
          </Text>
          {showCompareAt && product.compareAtPrice && (
            <Text className="text-sm font-sans-medium text-muted line-through">
              {formatMoney(product.compareAtPrice, product.currencyCode)}
            </Text>
          )}
        </View>
      </Pressable>
    </View>
  );
}
