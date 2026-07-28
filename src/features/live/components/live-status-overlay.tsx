import { Image } from 'expo-image';
import { ActivityIndicator, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { LiveSessionStatus } from '@/features/live/types';
import { Colors } from '@/theme';

const SCRIM = 'rgba(0,0,0,0.4)';

const MESSAGES: Partial<Record<LiveSessionStatus, { title: string; subtitle?: string }>> = {
  connecting: { title: 'Joining the live show', subtitle: 'One moment' },
  // The room is connected and the host is present, but no video is coming through — they have
  // their camera off, or the feed dropped.
  waitingForHost: {
    title: 'The host is not presenting yet',
    subtitle: 'Stay here — the show will start shortly',
  },
  ended: {
    title: 'The live show has ended',
    subtitle: 'Explore and shop the featured products',
  },
  error: { title: 'Could not join the live show', subtitle: 'Please try again in a moment' },
};

type Props = {
  status: LiveSessionStatus;
  thumbnailUrl: string | null;
};

/**
 * Covers the video whenever there is nothing to watch. The thumbnail stands in for the frame so
 * the screen never shows raw black.
 */
export function LiveStatusOverlay({ status, thumbnailUrl }: Props) {
  if (status === 'playing') return null;

  const message = MESSAGES[status];
  const isBusy = status === 'loading' || status === 'connecting';

  return (
    <View className="absolute inset-0">
      {thumbnailUrl && (
        <Image
          source={{ uri: thumbnailUrl }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          cachePolicy="memory-disk"
        />
      )}
      <View
        className="absolute inset-0 items-center justify-center px-8"
        style={{ backgroundColor: SCRIM }}
      >
        {isBusy && <ActivityIndicator color={Colors.white} className="mb-3" />}
        {message && (
          <>
            <Text className="text-center font-sans-bold text-[24px] leading-[30px] text-white">
              {message.title}
            </Text>
            {message.subtitle && (
              <Text className="mt-1 text-center font-sans text-[14px] text-white">
                {message.subtitle}
              </Text>
            )}
          </>
        )}
      </View>
    </View>
  );
}
