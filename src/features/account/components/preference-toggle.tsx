import { Switch, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

type Props = {
  label: string;
  description: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
};

/** A label + switch on one line with the explanation underneath, as both settings screens show. */
export function PreferenceToggle({ label, description, value, onValueChange }: Props) {
  return (
    <View className="pt-[16px]">
      <View className="flex-row items-center justify-between">
        <Text className="text-xl font-sans-semibold text-ink">{label}</Text>
        <Switch
          value={value}
          onValueChange={onValueChange}
          accessibilityLabel={`${label} toggle`}
          trackColor={{ true: Colors.brand, false: Colors.control }}
        />
      </View>
      <Text className="mt-[8px] text-base leading-[26px] text-muted">{description}</Text>
    </View>
  );
}
