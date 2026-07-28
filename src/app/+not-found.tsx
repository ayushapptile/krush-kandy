import { Link, Stack } from 'expo-router';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found', headerShown: true }} />
      <View className="flex-1 items-center justify-center gap-3 bg-white p-6">
        <Text className="text-lg font-sans-semibold text-ink">This screen does not exist.</Text>
        <Link href="/" className="text-brand">
          Go to home
        </Link>
      </View>
    </>
  );
}
