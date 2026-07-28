import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { formatMoney } from '@/lib/format';
import { sizedImageUrl } from '@/lib/image';
import type { CartLine } from '@/store/api/mappers/cart.mapper';
import { Colors } from '@/theme';

// Thumbnails render at 96dp.
const THUMB_WIDTH = 96;

const DEFAULT_VARIANT_TITLE = 'Default Title';

type Props = {
  line: CartLine;
  disabled?: boolean;
  onChangeQuantity: (lineId: string, quantity: number) => void;
  onRemove: (lineId: string) => void;
};

function StepperButton({
  name,
  accessibilityLabel,
  disabled,
  onPress,
}: {
  name: keyof typeof Ionicons.glyphMap;
  accessibilityLabel: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      className={`h-[32px] w-[32px] items-center justify-center rounded-full border border-control active:opacity-60 ${
        disabled ? 'opacity-40' : ''
      }`}
    >
      <Ionicons name={name} size={16} color={Colors.ink} />
    </Pressable>
  );
}

export function CartLineRow({ line, disabled = false, onChangeQuantity, onRemove }: Props) {
  const showVariant = line.variantTitle && line.variantTitle !== DEFAULT_VARIANT_TITLE;
  const atStock = line.quantityAvailable !== null && line.quantity >= line.quantityAvailable;

  return (
    <View className="flex-row gap-[12px] border-b border-line px-[16px] py-[16px]">
      {line.imageUrl ? (
        <Image
          source={{ uri: sizedImageUrl(line.imageUrl, THUMB_WIDTH) ?? undefined }}
          style={{
            width: THUMB_WIDTH,
            height: THUMB_WIDTH,
            borderRadius: 8,
            backgroundColor: Colors.surface,
          }}
          contentFit="cover"
          transition={150}
          cachePolicy="memory-disk"
        />
      ) : (
        <View className="h-[96px] w-[96px] rounded-[8px] bg-surface" />
      )}

      <View className="flex-1 gap-[6px]">
        <Text className="text-sm leading-5 text-ink" numberOfLines={2}>
          {line.productTitle}
        </Text>
        {showVariant && <Text className="text-xs text-muted">Size {line.variantTitle}</Text>}
        <Text className="text-sm font-sans-bold text-ink">
          {formatMoney(line.price, line.currencyCode)}
        </Text>

        {/* Production splits a pre-order line into what is authorised now and what is taken
            later, rather than showing one price the buyer will not actually be charged. */}
        {!!line.preOrder && (
          <View className="gap-[2px]">
            <View className="self-start rounded-[4px] bg-brand-soft px-[6px] py-[2px]">
              <Text className="text-[10px] font-sans-semibold text-brand">Pre-order</Text>
            </View>
            <Text className="text-xs text-muted">
              Pre-authorized at {formatMoney(line.preOrder.paidNow, line.preOrder.currencyCode)}
            </Text>
            <Text className="text-xs text-muted">
              {formatMoney(line.preOrder.remaining, line.preOrder.currencyCode)} on fulfilment
            </Text>
          </View>
        )}

        <View className="mt-[4px] flex-row items-center gap-[12px]">
          <StepperButton
            name="remove"
            accessibilityLabel="Decrease quantity"
            disabled={disabled}
            onPress={() => onChangeQuantity(line.id, line.quantity - 1)}
          />
          <Text className="min-w-[20px] text-center text-base text-ink">{line.quantity}</Text>
          <StepperButton
            name="add"
            accessibilityLabel="Increase quantity"
            disabled={disabled || atStock}
            onPress={() => onChangeQuantity(line.id, line.quantity + 1)}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove item"
            hitSlop={8}
            disabled={disabled}
            onPress={() => onRemove(line.id)}
            className="ml-auto active:opacity-60"
          >
            <Ionicons name="trash-outline" size={18} color={Colors.muted} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
