import { View } from 'react-native';

import { Text } from '@/components/ui/text';

type Props = {
  message: string;
};

export function AnnouncementBar({ message }: Props) {
  return (
    <View className="bg-brand px-4 py-3">
      <Text className="text-center text-base font-sans-medium leading-6 text-white">{message}</Text>
    </View>
  );
}
