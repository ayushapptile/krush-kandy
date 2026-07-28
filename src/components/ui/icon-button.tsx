import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

type Props = {
  name: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  size?: number;
  color?: string;
  /** Draws the thin circular outline used by the account and cart buttons. */
  bordered?: boolean;
  accessibilityLabel: string;
  className?: string;
  /** Red count bubble, e.g. cart quantity. Hidden when 0. */
  badge?: number;
};

export function IconButton({
  name,
  onPress,
  size = 22,
  color = Colors.icon,
  bordered = false,
  accessibilityLabel,
  className = '',
  badge = 0,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={8}
      // Explicit px: NativeWind's rem is 14 on native, so h-10 would be 35dp, not the 40dp production uses.
      className={`h-[40px] w-[40px] items-center justify-center active:opacity-50 ${
        bordered ? 'rounded-full border border-control' : ''
      } ${className}`}
    >
      <Ionicons name={name} size={size} color={color} />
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
