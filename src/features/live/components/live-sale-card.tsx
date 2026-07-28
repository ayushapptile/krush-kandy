import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { REPLAY_CARD_WIDTH } from '@/features/replays/layout';
import { formatCompactCount, formatRelativeTime } from '@/lib/format';
import type { LiveStream } from '@/store/api/mappers/live-stream.mapper';
import { Colors } from '@/theme';

// Matches ReplayCard so the two sit in one row without a seam.
const CARD_ASPECT_RATIO = 2 / 3;
const SCRIM_HEIGHT = '34%';
const SCRIM_COLORS = ['transparent', 'rgba(0,0,0,0.78)', 'rgba(0,0,0,1)'] as const;
const SCRIM_LOCATIONS = [0, 0.45, 1] as const;

type Props = {
  stream: LiveStream;
  viewerCount: number;
  startedAtIso: string | null;
  /**
   * The live video, when the caller has a session to render. Falls back to the stream thumbnail,
   * so the card is useful before (or without) a bound player.
   */
  videoSurface?: ReactNode;
  onPress: () => void;
};

/** First card in the Shop Live Sales row while a stream is on air. */
export function LiveSaleCard({ stream, viewerCount, startedAtIso, videoSurface, onPress }: Props) {
  const timeLabel = startedAtIso ? formatRelativeTime(startedAtIso) : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Live now: ${stream.title}`}
      onPress={onPress}
      style={{ width: REPLAY_CARD_WIDTH, aspectRatio: CARD_ASPECT_RATIO }}
      className="overflow-hidden rounded-[8px] bg-surface active:opacity-90"
    >
      {videoSurface ??
        (stream.thumbnailUrl && (
          <Image
            source={{ uri: stream.thumbnailUrl }}
            style={{ position: 'absolute', width: '100%', height: '100%' }}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
          />
        ))}

      <LinearGradient
        colors={[...SCRIM_COLORS]}
        locations={[...SCRIM_LOCATIONS]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: SCRIM_HEIGHT }}
      />

      <View className="flex-1 justify-between p-[8px]">
        <View className="flex-row items-center gap-[8px]">
          <View className="flex-row items-center gap-[6px] rounded-full bg-[#f0323c] px-[12px] py-[6px]">
            <Ionicons name="radio-outline" size={15} color={Colors.white} />
            <Text className="text-sm text-white">Live</Text>
          </View>

          <View className="flex-row items-center gap-[6px] rounded-full bg-viewer-pill px-[12px] py-[6px]">
            <Ionicons name="people" size={14} color={Colors.white} />
            <Text className="text-sm text-white">{formatCompactCount(viewerCount)}</Text>
          </View>
        </View>

        <View>
          <Text className="text-[17px] font-sans-bold leading-[22px] text-white" numberOfLines={2}>
            {stream.title}
          </Text>
          {!!timeLabel && <Text className="text-sm text-white">{timeLabel}</Text>}
        </View>
      </View>
    </Pressable>
  );
}
