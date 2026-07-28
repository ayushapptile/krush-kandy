import { Pressable, Text as RNText, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { LIVE_REACTIONS, type LiveReaction } from '@/features/live/reactions';

const TRAY_BG = 'rgba(0,0,0,0.55)';

/** Matches the reaction button's 44px box so tray and button share a centre line. */
const TRAY_WIDTH = 44;

type Props = {
  onSelect: (reaction: LiveReaction) => void;
};

/**
 * Opens upward from the reaction button as a compact tray. Deliberately no scrim: dimming the
 * video to pick a reaction hides the thing you are reacting to.
 */
export function ReactionPicker({ onSelect }: Props) {
  return (
    <Animated.View
      entering={FadeInDown.duration(140)}
      exiting={FadeOutDown.duration(120)}
      style={{
        backgroundColor: TRAY_BG,
        borderRadius: TRAY_WIDTH / 2,
        width: TRAY_WIDTH,
        alignItems: 'center',
        paddingVertical: 6,
        gap: 2,
      }}
    >
      {LIVE_REACTIONS.map((reaction) => (
        <Pressable
          key={reaction.id}
          accessibilityRole="button"
          accessibilityLabel={reaction.label}
          onPress={() => onSelect(reaction)}
          hitSlop={4}
          style={{
            width: TRAY_WIDTH,
            height: TRAY_WIDTH,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {({ pressed }) => (
            <View style={{ transform: [{ scale: pressed ? 1.25 : 1 }] }}>
              {/* Emoji renders through the system font, so not the themed Text wrapper. */}
              <RNText style={{ fontSize: 26 }}>{reaction.emoji}</RNText>
            </View>
          )}
        </Pressable>
      ))}
    </Animated.View>
  );
}
