import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { OrderSummary } from '@/store/api/mappers/order.mapper';
import { Colors } from '@/theme';

type Props = {
  order: OrderSummary;
  onPress: (order: OrderSummary) => void;
};

export function OrderRow({ order, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${order.name}${order.date ? `, ${order.date}` : ''}`}
      onPress={() => onPress(order)}
      className="flex-row items-center gap-[16px] border-b border-line px-[16px] py-[18px] active:opacity-60"
    >
      <View className="flex-1 gap-[2px]">
        <Text className="text-base font-sans-semibold text-ink">{order.name}</Text>
        {!!order.date && <Text className="text-sm text-muted">{order.date}</Text>}
        {!!order.status && <Text className="text-xs text-muted">{order.status}</Text>}
      </View>
      {!!order.total && (
        <Text className="text-base font-sans-semibold text-ink">{order.total}</Text>
      )}
      <Ionicons name="chevron-forward" size={20} color={Colors.ink} />
    </Pressable>
  );
}
