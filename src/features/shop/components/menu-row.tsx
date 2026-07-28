import { Ionicons } from '@expo/vector-icons';
import { Pressable } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

type Props = {
  title: string;
  /** Chevron shows only when the row drills deeper, as production's menu does. */
  hasChildren: boolean;
  onPress: () => void;
};

export function MenuRow({ title, hasChildren, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      className="flex-row items-center justify-between border-b border-line px-[16px] py-[22px] active:opacity-60"
    >
      <Text className="flex-1 pr-[12px] text-lg text-ink">{title}</Text>
      {hasChildren && <Ionicons name="chevron-forward" size={22} color={Colors.ink} />}
    </Pressable>
  );
}
