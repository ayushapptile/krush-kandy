import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';

import { Colors } from '@/theme';

/**
 * The heart that pops in the middle of the clip on a double tap. Driven by RN's Animated
 * rather than Reanimated: it is a one-shot scale-and-fade, so a worklet buys nothing.
 *
 * `nonce` changes on every double tap — including two in a row — so the animation restarts
 * instead of being swallowed because some `visible` flag was already true.
 */
export function LikeBurst({ nonce }: { nonce: number }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (nonce === 0) return;
    progress.setValue(0);
    Animated.sequence([
      Animated.timing(progress, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.back(2)),
        useNativeDriver: true,
      }),
      Animated.timing(progress, {
        toValue: 0,
        duration: 420,
        delay: 180,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  }, [nonce, progress]);

  return (
    <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
      <Animated.View
        style={{
          opacity: progress,
          transform: [
            { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.15] }) },
          ],
        }}
      >
        <Ionicons name="heart" size={120} color={Colors.brand} />
      </Animated.View>
    </View>
  );
}
