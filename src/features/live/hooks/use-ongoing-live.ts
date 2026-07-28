import { useMemo, useState } from 'react';

import { useGetLiveStreamsQuery } from '@/store/api/live-selling.api';

/** How often Home re-checks. A show starting is not urgent, but it should not need a refresh. */
const POLL_MS = 60_000;

/**
 * Whether a stream is on air, for Home's live card and banner.
 *
 * Separate from `useLiveSession` on purpose: this is a cheap poll with no Zego involvement, so
 * Home does not join a room merely to know a show exists.
 */
export function useOngoingLive() {
  const { data: streams = [] } = useGetLiveStreamsQuery(undefined, { pollingInterval: POLL_MS });
  const [dismissedId, setDismissedId] = useState<string | null>(null);

  const stream = useMemo(() => streams.find((item) => item.status === 'live') ?? null, [streams]);

  return {
    stream,
    /** Dismissal is per stream, so the next show's banner is not suppressed by this one's. */
    bannerVisible: !!stream && dismissedId !== stream.streamingId,
    dismissBanner: () => stream && setDismissedId(stream.streamingId),
  };
}
