import { Ionicons } from '@expo/vector-icons';
import { Pressable } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

const CHIP_BG = 'rgba(0,0,0,0.45)';

type Props = {
  hidden: boolean;
  onToggle: () => void;
};

export function HideCommentsToggle({ hidden, onToggle }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onToggle}
      hitSlop={6}
      className="ml-3 flex-row items-center gap-1 self-start rounded-full px-3 py-1.5"
      style={{ backgroundColor: CHIP_BG }}
    >
      <Ionicons name={hidden ? 'chevron-up' : 'chevron-down'} size={15} color={Colors.white} />
      <Text className="font-sans-semibold text-[13px] text-white">
        {hidden ? 'Show Comments' : 'Hide Comments'}
      </Text>
    </Pressable>
  );
}
