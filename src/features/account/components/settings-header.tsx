import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

/** Back chevron and centred title, as production's settings sub-screens show. */
export function SettingsHeader({ title }: { title: string }) {
  return (
    <View className="flex-row items-center px-[12px] py-[8px]">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        hitSlop={8}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/account'))}
        className="h-[40px] w-[40px] items-center justify-center active:opacity-60"
      >
        <Ionicons name="chevron-back" size={24} color={Colors.ink} />
      </Pressable>
      <Text className="flex-1 text-center text-lg font-sans-semibold text-ink">{title}</Text>
      <View className="h-[40px] w-[40px]" />
    </View>
  );
}
