import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

type Props = {
  /** Genuinely unavailable — renders "Sold out". */
  soldOut?: boolean;
  /** Request in flight — renders a spinner. Kept separate from soldOut on purpose. */
  loading?: boolean;
  label?: string;
  onPress?: () => void;
};

export function AddToCartButton({
  soldOut = false,
  loading = false,
  label = 'Add to Cart',
  onPress,
}: Props) {
  const isInactive = soldOut || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={soldOut ? 'Sold out' : label}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      disabled={isInactive}
      onPress={onPress}
      className={`h-[52px] flex-row items-center justify-center gap-2 rounded-[26px] border bg-white active:opacity-70 ${
        soldOut ? 'border-control' : 'border-brand'
      }`}
    >
      {loading ? (
        <ActivityIndicator color={Colors.brand} />
      ) : (
        <>
          <Ionicons name="cart-outline" size={20} color={soldOut ? Colors.muted : Colors.brand} />
          <Text className={`text-base font-sans-semibold ${soldOut ? 'text-muted' : 'text-brand'}`}>
            {soldOut ? 'Sold out' : label}
          </Text>
        </>
      )}
    </Pressable>
  );
}
