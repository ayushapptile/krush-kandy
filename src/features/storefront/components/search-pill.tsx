import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

/** The filled search entry pill used on Home and Shop; opens the search screen. */
export function SearchPill() {
  return (
    <Pressable
      accessibilityRole="search"
      accessibilityLabel="Search"
      onPress={() => router.push('/search')}
      className="mx-[16px] mt-[12px] h-[48px] flex-row items-center gap-[10px] rounded-full bg-surface px-[18px] active:opacity-70"
    >
      <Ionicons name="search-outline" size={20} color={Colors.muted} />
      <Text className="text-base text-muted">What are you looking for?</Text>
    </Pressable>
  );
}
