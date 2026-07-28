import { useGetReplaysQuery } from '@/store/api/live-selling.api';
import type { Replay } from '@/store/api/mappers/replay.mapper';

const HOME_ROW_LIMIT = 20;

/**
 * Replays for the home row. A failure here must never take the home screen down with it —
 * the carousel just renders nothing, same as when the store has no replays.
 */
export function useReplays({ enabled = true }: { enabled?: boolean } = {}): {
  replays: Replay[];
  isLoading: boolean;
} {
  const { data, isLoading } = useGetReplaysQuery({ limit: HOME_ROW_LIMIT }, { skip: !enabled });

  return { replays: data?.replays ?? [], isLoading };
}
