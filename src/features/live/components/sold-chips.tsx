import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { SoldCard } from '@/features/live/types';

const CHIP_BG = 'rgba(0,0,0,0.45)';

type Props = {
  cards: SoldCard[];
};

/** Host-announced sales, stacked above the comments and expiring on their own. */
export function SoldChips({ cards }: Props) {
  if (!cards.length) return null;

  return (
    <View className="items-start gap-1.5 px-3">
      {cards.map((card) => (
        <View
          key={card.id}
          className="max-w-[75%] flex-row items-center rounded-full px-3 py-1.5"
          style={{ backgroundColor: CHIP_BG }}
        >
          <Text className="font-sans-bold text-[13px] text-[#f5c451]">{card.quantity} SOLD </Text>
          <Text numberOfLines={1} className="flex-1 font-sans-semibold text-[13px] text-white">
            {card.productName}
          </Text>
        </View>
      ))}
    </View>
  );
}
