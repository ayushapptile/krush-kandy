import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

/**
 * Production's empty-state layout, measured off its empty-favourites screen (1240px at
 * 560dpi): a 134dp tinted circle holding the illustration, a 21dp bold heading, a 16dp muted
 * body on a tight 19dp leading, and a 43dp brand button spanning ~74% of the width. The whole
 * block is centred in the space between the header and the tab bar.
 *
 * Production's illustration is a bespoke open-box graphic. This uses an Ionicon in the same
 * sampled greys as the closest stand-in — swap in a real asset to match it exactly.
 */
const CIRCLE_SIZE = 134;
const ICON_SIZE = 58;

type Props = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon = 'cube-outline',
  title,
  message,
  actionLabel,
  onAction,
}: Props) {
  return (
    <View className="flex-1 items-center justify-center px-[24px]">
      <View
        className="items-center justify-center rounded-full bg-surface"
        style={{ width: CIRCLE_SIZE, height: CIRCLE_SIZE }}
      >
        <Ionicons name={icon} size={ICON_SIZE} color={Colors.emptyIcon} />
      </View>

      <Text className="mt-[24px] text-center text-xl font-sans-bold text-ink">{title}</Text>

      <Text className="mt-[10px] text-center text-base leading-[22px] text-muted">{message}</Text>

      {!!actionLabel && (
        // max-width keeps the button from stretching edge to edge on a wide screen, where
        // production's 74% would otherwise read as a full-bleed bar.
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          className="mt-[28px] h-[46px] w-full max-w-[340px] items-center justify-center rounded-[8px] bg-brand active:opacity-80"
        >
          <Text className="text-base font-sans-semibold text-white">{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}
