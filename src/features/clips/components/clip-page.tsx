import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { ClipActionRail } from '@/features/clips/components/clip-action-rail';
import { ClipProductCard } from '@/features/clips/components/clip-product-card';
import { LikeBurst } from '@/features/clips/components/like-burst';
import type { Clip } from '@/features/clips/types';

const DOUBLE_TAP_MS = 300;

type Props = {
  clip: Clip;
  height: number;
  isActive: boolean;
  muted: boolean;
  liked: boolean;
  onToggleMute: () => void;
  onToggleLike: () => void;
  /** Double tap only ever likes, never unlikes — the rail's heart is how you undo. */
  onLike: () => void;
  onComments: () => void;
  onShare: () => void;
  onBuy: () => void;
};

/**
 * One full-screen page of the reel. The player is created per mounted page, and the list
 * keeps only a few pages mounted at a time — playback follows `isActive` so scrolled-away
 * pages hold a paused player rather than several videos competing for decoders.
 */
export function ClipPage({
  clip,
  height,
  isActive,
  muted,
  liked,
  onToggleMute,
  onToggleLike,
  onLike,
  onComments,
  onShare,
  onBuy,
}: Props) {
  const lastTapAt = useRef(0);
  const [burstNonce, setBurstNonce] = useState(0);

  const player = useVideoPlayer(clip.videoUrl, (instance) => {
    instance.loop = true;
    instance.muted = true;
  });

  // Timed rather than a gesture-handler Tap: a Pressable lets the list keep the vertical pan,
  // so double-tapping to like cannot fight swiping to the next clip.
  function onTapVideo() {
    const now = Date.now();
    if (now - lastTapAt.current < DOUBLE_TAP_MS) {
      lastTapAt.current = 0;
      onLike();
      setBurstNonce((current) => current + 1);
      return;
    }
    lastTapAt.current = now;
  }

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  useEffect(() => {
    if (isActive) player.play();
    else {
      player.pause();
      // Rewound so returning to a clip restarts it, the way production does.
      player.currentTime = 0;
    }
  }, [isActive, player]);

  return (
    <View style={{ height }} className="bg-black">
      {/* Poster underneath: it shows through until the first frame decodes. */}
      {clip.posterUrl && (
        <Image
          source={{ uri: clip.posterUrl }}
          style={{ position: 'absolute', width: '100%', height }}
          contentFit="cover"
        />
      )}

      <VideoView
        player={player}
        style={{ width: '100%', height }}
        contentFit="cover"
        nativeControls={false}
      />

      {/* Covers the video only — the rail and product card sit above it and keep their taps. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Double tap to like"
        onPress={onTapVideo}
        className="absolute inset-0"
      />
      <LikeBurst nonce={burstNonce} />

      <ClipActionRail
        muted={muted}
        liked={liked}
        likes={clip.likes + (liked ? 1 : 0)}
        comments={clip.comments.length}
        onToggleMute={onToggleMute}
        onToggleLike={onToggleLike}
        onComments={onComments}
        onShare={onShare}
      />
      <ClipProductCard product={clip.product} onBuy={onBuy} />
    </View>
  );
}
