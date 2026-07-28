import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FlatList, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SectionHeader } from '@/components/ui/section-header';
import { Text } from '@/components/ui/text';
import { LiveSaleCard, LiveVideoSurface, useLiveSession, useOngoingLive } from '@/features/live';
import { ReplayCard, useReplays } from '@/features/replays';
import { Colors } from '@/theme';

const GRID_GUTTER = 16;
const GRID_GAP = 12;

/** Shown at the top when nothing is on air, matching the app's empty-live card. */
function NoLiveCard() {
  return (
    <View className="mx-[16px] mt-[8px] items-center gap-[10px] rounded-[16px] bg-surface px-[24px] py-[36px]">
      <Ionicons name="radio-outline" size={40} color={Colors.icon} />
      <Text className="text-center text-base text-muted">
        No livestreams are available at this moment. Check back soon!
      </Text>
    </View>
  );
}

export default function LiveScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { replays } = useReplays({ enabled: true });
  const { stream: liveStream } = useOngoingLive();
  const liveSession = useLiveSession();

  const cardWidth = (width - GRID_GUTTER * 2 - GRID_GAP) / 2;

  function openLive() {
    router.push({ pathname: '/live/[streamId]', params: { streamId: 'ongoing' } });
  }

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center px-[16px] py-[12px]">
        <Text className="text-xl font-sans-bold text-ink">Live</Text>
      </View>

      <FlatList
        data={replays}
        keyExtractor={(replay) => replay.id}
        numColumns={2}
        columnWrapperStyle={{ gap: GRID_GAP, paddingHorizontal: GRID_GUTTER }}
        contentContainerStyle={{ gap: GRID_GAP, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            {liveStream ? (
              <View className="px-[16px] pt-[8px]">
                <LiveSaleCard
                  stream={liveStream}
                  viewerCount={liveSession.viewerCount}
                  videoSurface={<LiveVideoSurface muted />}
                  startedAtIso={
                    liveStream.startedAtMs ? new Date(liveStream.startedAtMs).toISOString() : null
                  }
                  onPress={openLive}
                />
              </View>
            ) : (
              <NoLiveCard />
            )}
            <SectionHeader title="Past Streams" />
          </View>
        }
        renderItem={({ item }) => (
          <ReplayCard
            replay={item}
            width={cardWidth}
            onPress={(replay) =>
              router.push({ pathname: '/replay/[feedId]', params: { feedId: replay.id } })
            }
          />
        )}
      />
    </View>
  );
}
