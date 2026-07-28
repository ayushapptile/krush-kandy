import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { AppHeader } from '@/features/storefront';

type Props = {
  title: string;
};

export function PlaceholderScreen({ title }: Props) {
  return (
    <View className="flex-1 bg-white">
      <AppHeader />
      <View className="flex-1 items-center justify-center p-6">
        <Text className="text-xl font-sans-semibold text-muted">{title}</Text>
      </View>
    </View>
  );
}
