import type { ReactNode } from 'react';
import { FlatList, View } from 'react-native';

import { SectionHeader } from '@/components/ui/section-header';
import { ReplayCard } from '@/features/replays/components/replay-card';
import { REPLAY_CARD_GAP, REPLAY_CARD_WIDTH, REPLAY_ROW_GUTTER } from '@/features/replays/layout';
import type { Replay } from '@/store/api/mappers/replay.mapper';

type Props = {
  replays: Replay[];
  onReplayPress?: (replay: Replay) => void;
  /** Rendered before the replays — the live card takes this slot while a stream is on air. */
  leadingCard?: ReactNode;
  /** Section heading; defaults to production's "Shop Live Sales". */
  title?: string;
};

export function ReplayCarousel({
  replays,
  onReplayPress,
  leadingCard,
  title = 'Shop Live Sales',
}: Props) {
  // Production renders no heading and no empty state when there are no replays — the
  // section is simply absent, and the grid moves up. A live stream alone still earns the row.
  if (!replays.length && !leadingCard) return null;

  return (
    <View>
      <SectionHeader title={title} />
      <FlatList
        horizontal
        data={replays}
        keyExtractor={(replay) => replay.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: REPLAY_ROW_GUTTER, gap: REPLAY_CARD_GAP }}
        ListHeaderComponent={leadingCard ? <>{leadingCard}</> : null}
        // Snapping is not production behaviour; the row scrolls freely.
        renderItem={({ item }) => <ReplayCard replay={item} onPress={onReplayPress} />}
        getItemLayout={(_, index) => ({
          length: REPLAY_CARD_WIDTH + REPLAY_CARD_GAP,
          offset: (REPLAY_CARD_WIDTH + REPLAY_CARD_GAP) * index,
          index,
        })}
      />
    </View>
  );
}
