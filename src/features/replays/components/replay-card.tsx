import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { REPLAY_CARD_WIDTH } from '@/features/replays/layout';
import { formatCompactCount, formatRelativeTime } from '@/lib/format';
import type { Replay } from '@/store/api/mappers/replay.mapper';
import { Colors } from '@/theme';

// Production's cards are a 2:3 portrait. Its scrim reaches opaque black at the very bottom
// edge and is already dark behind the title, so most of the ramp happens in the top half.
const CARD_ASPECT_RATIO = 2 / 3;
const SCRIM_HEIGHT = '34%';
const SCRIM_COLORS = ['transparent', 'rgba(0,0,0,0.78)', 'rgba(0,0,0,1)'] as const;
const SCRIM_LOCATIONS = [0, 0.45, 1] as const;

type Props = {
  replay: Replay;
  onPress?: (replay: Replay) => void;
  /** Overrides the carousel card width — the Live grid passes a half-screen column width. */
  width?: number;
};

export function ReplayCard({ replay, onPress, width = REPLAY_CARD_WIDTH }: Props) {
  const timeLabel = formatRelativeTime(replay.publishedAt);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Replay: ${replay.title}`}
      onPress={() => onPress?.(replay)}
      style={{ width, aspectRatio: CARD_ASPECT_RATIO }}
      className="overflow-hidden rounded-[8px] bg-surface active:opacity-90"
    >
      {/* Bunny's poster, not the Shopify CDN — `sizedImageUrl`'s width transform is a
          Shopify-only lever and this host ignores it. */}
      {replay.thumbnailUrl && (
        <Image
          source={{ uri: replay.thumbnailUrl }}
          style={{ position: 'absolute', width: '100%', height: '100%' }}
          contentFit="cover"
          transition={150}
          cachePolicy="memory-disk"
        />
      )}

      {/* Bottom-anchored so the title sits on solid dark however tall the card renders. */}
      <LinearGradient
        colors={[...SCRIM_COLORS]}
        locations={[...SCRIM_LOCATIONS]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: SCRIM_HEIGHT }}
      />

      <View className="flex-1 justify-between p-[8px]">
        <View className="flex-row items-center gap-[8px]">
          <View className="flex-row items-center gap-[6px] rounded-full bg-white px-[12px] py-[6px]">
            <Ionicons name="play-outline" size={15} color={Colors.replay} />
            <Text className="text-sm text-replay">Replay</Text>
          </View>

          {/* Always shown, as in production — the pill is part of the card, not a badge that
              appears once a threshold is crossed. */}
          <View className="flex-row items-center gap-[6px] rounded-full bg-viewer-pill px-[12px] py-[6px]">
            <Ionicons name="people" size={14} color={Colors.white} />
            <Text className="text-sm text-white">{formatCompactCount(replay.viewCount)}</Text>
          </View>
        </View>

        <View>
          {/* 17px, not text-base/text-lg: production's title measures 0.083 of the card
              width, which lands between the two steps on our scale. */}
          <Text className="text-[17px] font-sans-bold leading-[22px] text-white" numberOfLines={2}>
            {replay.title}
          </Text>
          {!!timeLabel && <Text className="text-sm text-white">{timeLabel}</Text>}
        </View>
      </View>
    </Pressable>
  );
}
