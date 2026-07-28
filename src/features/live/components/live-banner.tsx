import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

const GRADIENT = ['#c8202b', '#e8555f'] as const;

type Props = {
  onPress: () => void;
  onDismiss: () => void;
};

/** Sits above the tab bar while a stream is on air. Dismissible, and stays dismissed per stream. */
export function LiveBanner({ onPress, onDismiss }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="We are live now. Join the live shopping experience."
      onPress={onPress}
      className="mx-3 overflow-hidden rounded-[10px] active:opacity-90"
    >
      <LinearGradient colors={[...GRADIENT]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
        <View className="flex-row items-center gap-3 py-3 pl-3 pr-9">
          <Ionicons name="videocam" size={24} color={Colors.white} />

          <View className="flex-1">
            <Text className="font-sans-bold text-[16px] text-white">We are live now!</Text>
            <Text className="font-sans text-[14px] text-white">
              Join us now for a live shopping experience.
            </Text>
          </View>
        </View>
      </LinearGradient>

      {/* Its own Pressable so dismissing does not also open the stream. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss live banner"
        hitSlop={8}
        onPress={onDismiss}
        className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-[#00000055]"
      >
        <Ionicons name="close" size={15} color={Colors.white} />
      </Pressable>
    </Pressable>
  );
}
