import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { formatCompactCount } from '@/lib/format';

type Props = {
  muted: boolean;
  liked: boolean;
  likes: number;
  comments: number;
  onToggleMute: () => void;
  onToggleLike: () => void;
  onComments: () => void;
  onShare: () => void;
};

function RailButton({
  icon,
  label,
  tint,
  accessibilityLabel,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label?: string;
  tint?: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={6}
      className="h-[56px] w-[56px] items-center justify-center rounded-[8px] bg-scrim active:opacity-70"
    >
      <Ionicons name={icon} size={26} color={tint ?? '#ffffff'} />
      {label !== undefined && (
        <Text className="pt-[2px] text-xs font-sans-semibold text-white">{label}</Text>
      )}
    </Pressable>
  );
}

/** Production's right-hand rail: mute, like with count, comments with count, share. */
export function ClipActionRail({
  muted,
  liked,
  likes,
  comments,
  onToggleMute,
  onToggleLike,
  onComments,
  onShare,
}: Props) {
  return (
    <View className="absolute bottom-[16px] right-[12px] gap-[8px]">
      <RailButton
        icon={muted ? 'volume-mute' : 'volume-high'}
        accessibilityLabel={muted ? 'Unmute' : 'Mute'}
        onPress={onToggleMute}
      />
      <RailButton
        icon={liked ? 'heart' : 'heart-outline'}
        tint={liked ? '#fe619e' : undefined}
        label={formatCompactCount(likes)}
        accessibilityLabel={liked ? 'Unlike' : 'Like'}
        onPress={onToggleLike}
      />
      <RailButton
        icon="chatbubble-ellipses-outline"
        label={formatCompactCount(comments)}
        accessibilityLabel="Comments"
        onPress={onComments}
      />
      <RailButton icon="share-social-outline" accessibilityLabel="Share" onPress={onShare} />
    </View>
  );
}
