import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { formatMoney, formatShortDate } from '@/lib/format';
import { sizedImageUrl } from '@/lib/image';
import { canPreOrder, type WaitlistItem } from '@/store/api/mappers/waitlist.mapper';
import { Colors } from '@/theme';

// Production's waitlist image is 4:5, taller than the square product-grid card.
const IMAGE_ASPECT = 4 / 5;
const CARD_IMAGE_WIDTH = 220;
const FAVORITE_SIZE = 22;
const DEFAULT_VARIANT_TITLE = 'Default Title';

type Props = {
  item: WaitlistItem;
  addedAt: string;
  isFavorite?: boolean;
  isBusy?: boolean;
  onPress?: (item: WaitlistItem, options: { playVideo: boolean }) => void;
  onToggleFavorite?: (item: WaitlistItem) => void;
  onRemove?: (variantId: string) => void;
  onPreauthorize?: (item: WaitlistItem) => void;
};

/**
 * Production's waitlist card: the product-grid card plus what a waitlist needs — the exact
 * variant waited on, when it was added, a remove control, and the pre-authorise CTA. Media
 * behaviour is deliberately identical to the grid, video badge included.
 */
export function WaitlistCard({
  item,
  addedAt,
  isFavorite = false,
  isBusy = false,
  onPress,
  onToggleFavorite,
  onRemove,
  onPreauthorize,
}: Props) {
  const showVariant = item.variantLabel && item.variantLabel !== DEFAULT_VARIANT_TITLE;
  // The CTA is only honest when the variant is actually enrolled for pre-order; a plain
  // out-of-stock item can only be waited on.
  const preOrderable = canPreOrder(item);

  return (
    <View className="flex-1 overflow-hidden rounded-[16px] border border-line bg-white">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item.hasVideo ? `${item.productTitle}, play video` : item.productTitle}
        onPress={() => onPress?.(item, { playVideo: true })}
        className="relative active:opacity-70"
      >
        {item.imageUrl ? (
          <Image
            source={{ uri: sizedImageUrl(item.imageUrl, CARD_IMAGE_WIDTH) ?? undefined }}
            accessibilityLabel={item.imageAlt ?? undefined}
            style={{ width: '100%', aspectRatio: IMAGE_ASPECT, backgroundColor: Colors.surface }}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
          />
        ) : (
          <View style={{ width: '100%', aspectRatio: IMAGE_ASPECT }} className="bg-surface" />
        )}

        {item.hasVideo && (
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
          onPress={() => onToggleFavorite?.(item)}
          className="absolute right-2 top-2"
        >
          {/* Opaque star, as on the grid card: white fill behind the pink stroke. */}
          <Ionicons name="star" size={FAVORITE_SIZE} color={Colors.white} />
          <Ionicons
            name={isFavorite ? 'star' : 'star-outline'}
            size={FAVORITE_SIZE}
            color={Colors.brand}
            style={{ position: 'absolute', top: 0, left: 0 }}
          />
        </Pressable>
      </Pressable>

      <View className="gap-[10px] px-[12px] pb-[14px] pt-[12px]">
        <View className="flex-row items-start gap-[8px]">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.productTitle}
            onPress={() => onPress?.(item, { playVideo: false })}
            className="flex-1 active:opacity-70"
          >
            <Text className="text-[17px] leading-[23px] text-ink" numberOfLines={2}>
              {item.productTitle}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${item.productTitle} from waitlist`}
            hitSlop={8}
            onPress={() => onRemove?.(item.variantId)}
            className="active:opacity-60"
          >
            <Ionicons name="trash-outline" size={20} color={Colors.logout} />
          </Pressable>
        </View>

        <Text className="text-xl font-sans-bold text-ink">
          {formatMoney(item.price, item.currencyCode)}
        </Text>

        {!!showVariant && <Text className="text-[17px] text-ink">{item.variantLabel}</Text>}

        <Text className="text-[15px] text-ink">Added on {formatShortDate(addedAt)}</Text>
      </View>

      {/* Full-bleed: production's CTA runs edge to edge at the foot of the card. */}
      <View>
        {preOrderable ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Preauthorize Now"
            disabled={isBusy}
            onPress={() => onPreauthorize?.(item)}
            className={`h-[50px] items-center justify-center rounded-b-[15px] bg-brand active:opacity-80 ${
              isBusy ? 'opacity-60' : ''
            }`}
          >
            <Text className="text-base font-sans-semibold text-white">Preauthorize Now</Text>
          </Pressable>
        ) : (
          // Not enrolled for pre-order: say what the waitlist will actually do rather than
          // offering a pre-authorisation checkout cannot take.
          <View className="h-[50px] items-center justify-center rounded-b-[15px] bg-surface">
            <Text className="text-base text-muted">Waiting for restock</Text>
          </View>
        )}
      </View>
    </View>
  );
}
