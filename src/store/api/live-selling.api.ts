import { createApi } from '@reduxjs/toolkit/query/react';

import { Env } from '@/lib/env';
import {
  liveSellingBaseQuery,
  SHOPPABLE_FEED_WIDGET_PLACEHOLDER,
} from '@/store/api/live-selling-client';
import {
  toLiveStream,
  toLiveStreams,
  type LiveStream,
  type RawLiveStreams,
  type RawStreamInfo,
  type RawZegoToken,
} from '@/store/api/mappers/live-stream.mapper';
import {
  toReplayChunks,
  toReplayFeed,
  toReplaySegments,
  type RawProductTimes,
  type ReplaySegment,
  type RawFeedChunks,
  type RawShoppableFeeds,
  type ReplayChunk,
  type ReplayFeed,
} from '@/store/api/mappers/replay.mapper';

export const liveSellingApi = createApi({
  reducerPath: 'liveSellingApi',
  baseQuery: liveSellingBaseQuery,
  tagTypes: ['Replay', 'LiveStream'],
  endpoints: (build) => ({
    // Every stream the tenant has. Migrated CommentSold replays produce no record here, so an
    // empty array means "nobody has gone live", not "misconfigured".
    getLiveStreams: build.query<LiveStream[], void>({
      query: () => ({ url: `/live-streaming/plugin/${Env.liveSelling.companyId}` }),
      transformResponse: (response: RawLiveStreams) => toLiveStreams(response),
      providesTags: ['LiveStream'],
    }),

    // One stream, public. Used to refresh giveaway/mixer state without refetching the list.
    getStreamInfo: build.query<LiveStream | null, string>({
      query: (streamingId) => ({ url: `/live-streaming/plugin/stream-info/${streamingId}` }),
      transformResponse: (response: RawStreamInfo) =>
        response?.data ? toLiveStream(response.data) : null,
    }),

    // Zego room credential. Anonymous — the endpoint is authenticateOptional.
    getZegoToken: build.mutation<string | null, { viewerId: string; streamingId: string }>({
      query: ({ viewerId, streamingId }) => ({
        url: '/live-streaming/token',
        method: 'POST',
        body: { user_id: viewerId, streaming_id: streamingId },
      }),
      transformResponse: (response: RawZegoToken) => response?.data ?? null,
    }),

    // The service filters to sf_type in (reel, livestream_replay, live) and sorts by
    // published_at desc; the mapper narrows that to replays.
    getReplays: build.query<ReplayFeed, { limit?: number; offset?: number } | void>({
      query: (args) => ({
        url: `/widget/plugin/shoppable-feeds/${SHOPPABLE_FEED_WIDGET_PLACEHOLDER}`,
        params: { limit: args?.limit ?? 20, offset: args?.offset ?? 0, isClip: false },
      }),
      transformResponse: (response: RawShoppableFeeds) => toReplayFeed(response),
      providesTags: ['Replay'],
    }),

    // Per-product segments of one replay. Requires shoppable_feed_id — streaming_id 400s.
    getReplayChunks: build.query<ReplayChunk[], { feedId: string; page?: number }>({
      query: ({ feedId, page = 1 }) => ({
        url: '/live-streaming/plugin/shoppable-feeds/chunks',
        params: { shoppable_feed_id: feedId, page },
      }),
      transformResponse: (response: RawFeedChunks) => toReplayChunks(response),
    }),

    // When each product was on screen during the recording, so a replay can follow the host's
    // running order instead of showing a static list.
    getReplayProductTimes: build.query<ReplaySegment[], string>({
      query: (feedId) => ({ url: `/live-streaming/product/time/${feedId}` }),
      transformResponse: (response: RawProductTimes) => toReplaySegments(response),
    }),

    // Drives the view count shown on the card. Nothing else increments it.
    incrementReplayViews: build.mutation<unknown, string>({
      query: (feedId) => ({
        url: '/event-count/view-count',
        method: 'POST',
        body: { shoppable_feed_id: feedId },
      }),
    }),
  }),
});

export const {
  useGetReplaysQuery,
  useGetReplayChunksQuery,
  useGetReplayProductTimesQuery,
  useIncrementReplayViewsMutation,
  useGetLiveStreamsQuery,
  useGetStreamInfoQuery,
  useGetZegoTokenMutation,
} = liveSellingApi;
