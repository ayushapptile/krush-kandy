import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { Text } from '@/components/ui/text';
import { findFirstVideoIndex, isVideoMedia, type ProductMediaItem } from '@/features/catalog/media';
import { MediaDots } from '@/features/pdp/components/media-dots';
import { sizedImageUrl } from '@/lib/image';
import { Colors } from '@/theme';

// Sampled from the production PDP: mute is smaller than pause/fullscreen.
const MUTE_SIZE = 40;
const CONTROL_SIZE = 48;
const FEATURED_LIVE_LABEL = 'Featured live';
const PLAY_VIDEOS_LABEL = 'Play Videos';

type Props = {
  media: ProductMediaItem[];
  initialIndex: number;
  autoPlay?: boolean;
};

/** White circle, hairline border, dark slate icon — production's video control style. */
function VideoControl({
  name,
  onPress,
  accessibilityLabel,
  size = CONTROL_SIZE,
  className = '',
}: {
  name: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  className?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      onPress={onPress}
      className={`items-center justify-center rounded-full border border-hairline bg-white active:opacity-70 ${className}`}
      style={{ width: size, height: size }}
    >
      <Ionicons name={name} size={size * 0.45} color={Colors.videoIcon} />
    </Pressable>
  );
}

function ImageSlide({ item, width }: { item: ProductMediaItem; width: number }) {
  return (
    <View style={{ width, height: width }} className="bg-surface">
      {item.posterUrl && (
        <Image
          source={{ uri: sizedImageUrl(item.posterUrl, width) ?? undefined }}
          accessibilityLabel={item.alt ?? undefined}
          style={{ width, height: width }}
          contentFit="cover"
          transition={150}
          cachePolicy="memory-disk"
        />
      )}
    </View>
  );
}

function VideoSlide({
  item,
  width,
  muted,
  isActive,
  paused,
  fullscreen,
  viewRef,
  onFullscreenChange,
}: {
  item: ProductMediaItem;
  width: number;
  muted: boolean;
  isActive: boolean;
  paused: boolean;
  fullscreen: boolean;
  viewRef: React.RefObject<VideoView | null>;
  onFullscreenChange: (value: boolean) => void;
}) {
  const player = useVideoPlayer(item.videoUrl ?? '', (instance) => {
    instance.loop = true;
    instance.muted = muted;
  });

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  // Only the visible slide plays — otherwise every off-screen video autoplays at once.
  useEffect(() => {
    if (isActive && !paused) player.play();
    else player.pause();
  }, [player, isActive, paused]);

  if (!item.videoUrl) return <ImageSlide item={item} width={width} />;

  return (
    // contentFit="contain" on white: production letterboxes portrait video rather than
    // cropping it. nativeControls is enabled ONLY in fullscreen — inline it duplicated our
    // overlay controls, but fullscreen needs the native chrome to offer a way back out.
    <View style={{ width, height: width }} className="bg-white">
      <VideoView
        ref={isActive ? viewRef : undefined}
        player={player}
        style={{ width, height: width }}
        contentFit="contain"
        nativeControls={fullscreen}
        fullscreenOptions={{ enable: true }}
        onFullscreenEnter={() => onFullscreenChange(true)}
        onFullscreenExit={() => onFullscreenChange(false)}
      />
    </View>
  );
}

/**
 * Square media pager ported from the engine's ProductImageVideoSliderPDP: dots pill,
 * "Play Videos" shortcut on image slides, mute/pause/fullscreen on video slides.
 */
export function ProductMediaSlider({ media, initialIndex, autoPlay = false }: Props) {
  const [width, setWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [isMuted, setIsMuted] = useState(true);
  // Matches the widget default (isPaused: false) — the active video plays on arrival.
  const [isPaused, setIsPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const listRef = useRef<FlatList<ProductMediaItem>>(null);
  const videoViewRef = useRef<VideoView | null>(null);

  const firstVideoIndex = findFirstVideoIndex(media);
  const hasVideo = firstVideoIndex >= 0;
  const activeIsVideo = media[activeIndex] ? isVideoMedia(media[activeIndex]) : false;

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  }, []);

  const goToIndex = useCallback((index: number) => {
    listRef.current?.scrollToIndex({ index, animated: true });
    setActiveIndex(index);
  }, []);

  const onMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (width === 0) return;
      setActiveIndex(Math.round(event.nativeEvent.contentOffset.x / width));
    },
    [width]
  );

  if (media.length === 0) {
    return <View onLayout={onLayout} className="aspect-square w-full bg-surface" />;
  }

  return (
    <View onLayout={onLayout} className="w-full" style={width ? { height: width } : undefined}>
      {width > 0 && (
        <FlatList
          ref={listRef}
          data={media}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          snapToInterval={width}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={initialIndex}
          getItemLayout={(_data, index) => ({ length: width, offset: width * index, index })}
          onMomentumScrollEnd={onMomentumScrollEnd}
          onScrollEndDrag={onMomentumScrollEnd}
          renderItem={({ item, index }) =>
            isVideoMedia(item) ? (
              <VideoSlide
                item={item}
                width={width}
                muted={isMuted}
                isActive={index === activeIndex}
                paused={isPaused}
                fullscreen={isFullscreen}
                viewRef={videoViewRef}
                onFullscreenChange={setIsFullscreen}
              />
            ) : (
              <ImageSlide item={item} width={width} />
            )
          }
        />
      )}

      {activeIsVideo && (
        <Text
          pointerEvents="none"
          className="absolute bottom-[56px] left-4 text-lg font-sans-semibold"
          style={{ color: 'rgba(255,255,255,0.85)' }}
        >
          {FEATURED_LIVE_LABEL}
        </Text>
      )}

      {activeIsVideo && (
        <VideoControl
          name={isMuted ? 'volume-mute-outline' : 'volume-high-outline'}
          accessibilityLabel={isMuted ? 'Unmute' : 'Mute'}
          size={MUTE_SIZE}
          onPress={() => setIsMuted((value) => !value)}
          className="absolute bottom-[12px] left-[12px]"
        />
      )}

      <MediaDots count={media.length} activeIndex={activeIndex} onSelect={goToIndex} />

      {!activeIsVideo && hasVideo && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={PLAY_VIDEOS_LABEL}
          onPress={() => goToIndex(firstVideoIndex)}
          className="absolute bottom-[12px] right-[12px] h-[26px] flex-row items-center justify-center rounded-[13px] bg-white px-[10px] active:opacity-80"
        >
          <Text className="text-xs font-sans-semibold text-brand">{PLAY_VIDEOS_LABEL}</Text>
          <Ionicons name="play" size={11} color={Colors.brand} style={{ marginLeft: 4 }} />
        </Pressable>
      )}

      {activeIsVideo && (
        <View className="absolute bottom-[12px] right-[12px] flex-row items-center gap-[10px]">
          <VideoControl
            name={isPaused ? 'play' : 'pause'}
            accessibilityLabel={isPaused ? 'Play' : 'Pause'}
            onPress={() => setIsPaused((value) => !value)}
          />
          <VideoControl
            name="resize-outline"
            accessibilityLabel="Fullscreen"
            onPress={() => videoViewRef.current?.enterFullscreen()}
          />
        </View>
      )}
    </View>
  );
}
