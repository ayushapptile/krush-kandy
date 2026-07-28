import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { useAccount } from '@/features/account';
import { Colors } from '@/theme';

type Props = {
  onAddToWaitlist?: () => void;
};

/**
 * Replaces the price + Add to Cart footer when the chosen variant is unavailable.
 * Production drops the price entirely here and offers the waitlist instead.
 */
export function VariantOutOfStock({ onAddToWaitlist }: Props) {
  // Production gates the waitlist behind an account, so the label reflects that.
  const { isLoggedIn } = useAccount();
  const label = isLoggedIn ? 'Add to Waitlist' : 'Login to Waitlist';

  return (
    <View className="gap-[8px] px-[16px] pt-[16px]">
      <Text className="text-xl font-sans-bold text-black">Variant Out Of Stock</Text>
      <Text className="text-base leading-6 text-muted">
        Be the first to know when it&apos;s back—waitlist it!
      </Text>

      <View className="mt-[8px] h-[1px] bg-line" />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onAddToWaitlist}
        className="mt-[8px] h-[52px] flex-row items-center justify-center gap-2 rounded-[26px] border border-brand bg-white active:opacity-70"
      >
        <Ionicons name="heart-outline" size={20} color={Colors.brand} />
        <Text className="text-base font-sans-semibold text-brand">{label}</Text>
      </Pressable>
    </View>
  );
}
