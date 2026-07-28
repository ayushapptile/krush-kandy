import { View } from 'react-native';

import { Text } from '@/components/ui/text';

type Props = {
  title: string;
  action?: React.ReactNode;
};

export function SectionHeader({ title, action }: Props) {
  return (
    <View className="flex-row items-center justify-between px-4 py-3">
      <Text className="text-xl font-sans-semibold text-ink">{title}</Text>
      {action}
    </View>
  );
}
