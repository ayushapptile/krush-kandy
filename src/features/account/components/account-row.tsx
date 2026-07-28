import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  /** Small outlined pill on the right, e.g. "Enabled" next to Notifications. */
  chip?: string;
  onPress?: () => void;
};

export function AccountRow({ icon, label, chip, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="flex-row items-center gap-[16px] border-b border-line px-[16px] py-[18px] active:opacity-60"
    >
      <Ionicons name={icon} size={22} color={Colors.ink} />
      <Text className="flex-1 text-base text-ink">{label}</Text>
      {chip && (
        <View className="rounded-[12px] border border-brand px-[10px] py-[3px]">
          <Text className="text-xs text-brand">{chip}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={20} color={Colors.ink} />
    </Pressable>
  );
}
