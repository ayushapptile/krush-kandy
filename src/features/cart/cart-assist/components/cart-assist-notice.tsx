import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setCartAssistNotice } from '@/store/slices/cart-assist.slice';
import { Colors } from '@/theme';

const DISMISS_AFTER_MS = 4_000;

/**
 * Clears a tab bar, and on the cart screen sits just above the Checkout button rather than
 * over it — the one control the shopper is most likely to be reaching for when this appears.
 */
const BOTTOM_OFFSET = 80;

/** How far below its resting place the toast starts, in points. */
const TRAVEL = 24;

const FADE_MS = 180;

/**
 * Tells the shopper their cart changed on its own. Cart Assist can swap or empty the cart from
 * under them, and a cart that silently gains or loses items reads as a bug — so the one piece
 * of UI this feature needs is an acknowledgement that it was deliberate.
 *
 * Rises from the bottom, matching where the engine puts the same message.
 */
export function CartAssistNotice() {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const notice = useAppSelector((state) => state.cartAssist.notice);

  const translateY = useRef(new Animated.Value(TRAVEL)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  // Animates out before clearing the state, so the toast is never yanked off screen — the
  // dispatch is what unmounts this, so it has to come last.
  const dismiss = useCallback(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: FADE_MS, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: TRAVEL, duration: FADE_MS, useNativeDriver: true }),
    ]).start(() => dispatch(setCartAssistNotice(null)));
  }, [dispatch, opacity, translateY]);

  useEffect(() => {
    if (!notice) return;

    // Reset rather than animate from wherever the last toast left off: a second notice
    // arriving should rise the same way the first one did.
    translateY.setValue(TRAVEL);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 18,
        stiffness: 180,
      }),
      Animated.timing(opacity, { toValue: 1, duration: FADE_MS, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(dismiss, DISMISS_AFTER_MS);
    return () => clearTimeout(timer);
  }, [dismiss, notice, opacity, translateY]);

  if (!notice) return null;

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 z-50 px-[12px]"
      style={{ paddingBottom: insets.bottom + BOTTOM_OFFSET }}
    >
      <Animated.View style={{ opacity, transform: [{ translateY }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${notice}. Dismiss`}
          onPress={dismiss}
          className="flex-row items-center gap-[10px] rounded-[12px] bg-ink px-[14px] py-[12px] active:opacity-80"
        >
          <Ionicons name="cart-outline" size={18} color={Colors.white} />
          <Text className="flex-1 text-[14px] leading-[19px] text-white">{notice}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}
