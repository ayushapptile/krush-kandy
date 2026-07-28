import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { useCart } from '@/features/cart';
import { Colors } from '@/theme';

const SIZE = 40;

type Props = {
  /** Absolute offset from the top of the screen; the caller owns the placement. */
  top: number;
  isFavorite?: boolean;
  onBack: () => void;
  onToggleFavorite?: () => void;
  /** Defaults to opening the cart, so the button is never inert. */
  onCart?: () => void;
};

function ScrimButton({
  name,
  accessibilityLabel,
  onPress,
  badge = 0,
  color = Colors.white,
}: {
  name: keyof typeof Ionicons.glyphMap;
  accessibilityLabel: string;
  onPress?: () => void;
  badge?: number;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      onPress={onPress}
      className="items-center justify-center rounded-full bg-scrim active:opacity-80"
      style={{ width: SIZE, height: SIZE }}
    >
      <Ionicons name={name} size={SIZE * 0.55} color={color} />
      {badge > 0 && (
        <View className="absolute right-0 top-0 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-[4px]">
          <Text className="text-[10px] font-sans-bold text-white">
            {badge > 99 ? '99+' : badge}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/**
 * Back / favourite / cart pinned over the media. It sits outside the PDP's ScrollView so
 * the row stays put while the page scrolls; box-none lets scroll gestures through the gap
 * between the buttons.
 */
export function PdpOverlayControls({
  top,
  isFavorite = false,
  onBack,
  onToggleFavorite,
  onCart,
}: Props) {
  const { cart } = useCart();

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-[12px] right-[12px] flex-row items-center justify-between"
      style={{ top }}
    >
      <ScrimButton name="chevron-back" accessibilityLabel="Go back" onPress={onBack} />
      <View className="flex-row items-center gap-[12px]">
        {/* Omitted where there is nothing to favourite — a replay, for instance — rather
            than rendering an inert star. */}
        {!!onToggleFavorite && (
          <ScrimButton
            name={isFavorite ? 'star' : 'star-outline'}
            accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            // Favourited fills with the brand accent; unfavourited stays white on the scrim.
            color={isFavorite ? Colors.brand : Colors.white}
            onPress={onToggleFavorite}
          />
        )}
        <ScrimButton
          name="cart-outline"
          accessibilityLabel="Cart"
          badge={cart.totalQuantity}
          onPress={onCart ?? (() => router.push('/cart'))}
        />
      </View>
    </View>
  );
}
