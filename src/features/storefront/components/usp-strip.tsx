import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

type Usp = { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle: string };

// The home "USP List" section — copy read verbatim from the published Krush Kandy app.
const USPS: Usp[] = [
  { icon: 'cube-outline', title: 'Free Shipping', subtitle: 'On orders over $50' },
  {
    icon: 'card-outline',
    title: 'Flexible Payment',
    subtitle: 'Pay with Multiple Credit Cards, Payment Plans etc',
  },
  {
    icon: 'refresh-outline',
    title: '14-Days Return',
    subtitle: 'Exchange/Return within 14 days',
  },
  {
    icon: 'mail-outline',
    title: 'Premium Email Support',
    subtitle: 'Enjoy our premium customer support',
  },
];

export function UspStrip() {
  return (
    <View className="mt-[8px] gap-[12px] bg-brand-soft px-[16px] py-[20px]">
      {USPS.map((usp) => (
        <View
          key={usp.title}
          className="flex-row items-center gap-[16px] rounded-[16px] bg-white px-[16px] py-[16px]"
        >
          <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-brand-soft">
            <Ionicons name={usp.icon} size={22} color={Colors.brand} />
          </View>
          <View className="flex-1">
            <Text className="text-base font-sans-bold text-ink">{usp.title}</Text>
            <Text className="text-sm text-muted">{usp.subtitle}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}
