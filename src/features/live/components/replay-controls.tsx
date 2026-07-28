import { Ionicons } from '@expo/vector-icons';
import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

const CHIP_BG = 'rgba(0,0,0,0.45)';
const TRACK_BG = 'rgba(255,255,255,0.3)';
const TRACK_HEIGHT = 4;
const KNOB_SIZE = 13;
/** Generous vertical padding so the thin track is still an easy target. */
const TRACK_HIT_PADDING = 12;
/** Fits "1:12:23"; both ends reserve it so the track stays put as the elapsed digits change. */
const LABEL_WIDTH = 52;

export const SKIP_MS = 10_000;

function formatClock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const pad = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

type Props = {
  /** Where the knob sits. The screen feeds the scrub position back while dragging. */
  positionMs: number;
  durationMs: number;
  isPlaying: boolean;
  /** Fired continuously while dragging so the screen can follow along, e.g. the product card. */
  onScrub: (ms: number) => void;
  /** Fired on release with the final position. */
  onSeek: (ms: number) => void;
  onSkip: (deltaMs: number) => void;
  onTogglePlay: () => void;
};

/** Transport controls for a recording: skip, play/pause, and a draggable progress track. */
export function ReplayControls({
  positionMs,
  durationMs,
  isPlaying,
  onScrub,
  onSeek,
  onSkip,
  onTogglePlay,
}: Props) {
  const [trackWidth, setTrackWidth] = useState(0);
  const widthRef = useRef(0);
  const durationRef = useRef(0);
  /** Last scrub position, so release can seek without reading state inside an updater. */
  const latestRef = useRef(0);
  widthRef.current = trackWidth;
  durationRef.current = durationMs;
  latestRef.current = positionMs;

  const progress = durationMs > 0 ? Math.min(1, Math.max(0, positionMs / durationMs)) : 0;

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          const width = widthRef.current;
          if (!width || !durationRef.current) return;
          const ratio = Math.min(1, Math.max(0, event.nativeEvent.locationX / width));
          const ms = ratio * durationRef.current;
          latestRef.current = ms;
          onScrub(ms);
        },
        onPanResponderMove: (event, gesture) => {
          const width = widthRef.current;
          if (!width || !durationRef.current) return;
          // `locationX` is unreliable mid-drag once the touch leaves the view, so track the
          // start point plus the gesture delta instead.
          const startRatio = (event.nativeEvent.locationX - gesture.dx) / width;
          const ratio = Math.min(1, Math.max(0, startRatio + gesture.dx / width));
          const ms = ratio * durationRef.current;
          latestRef.current = ms;
          onScrub(ms);
        },
        // Read the position from a ref rather than a state updater: an updater runs during
        // React's render phase, and calling the parent from there updates a component mid-render.
        onPanResponderRelease: () => onSeek(latestRef.current),
        onPanResponderTerminate: () => onSeek(latestRef.current),
      }),
    [onScrub, onSeek]
  );

  return (
    <View className="px-3">
      <View className="mb-2 flex-row items-center justify-center gap-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back 10 seconds"
          hitSlop={8}
          onPress={() => onSkip(-SKIP_MS)}
          className="h-10 w-10 items-center justify-center rounded-full"
          style={{ backgroundColor: CHIP_BG }}
        >
          <Ionicons name="play-back" size={17} color={Colors.white} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
          hitSlop={8}
          onPress={onTogglePlay}
          className="h-12 w-12 items-center justify-center rounded-full"
          style={{ backgroundColor: CHIP_BG }}
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={22}
            color={Colors.white}
            // The play glyph is visually left-heavy; nudge it onto the circle's centre.
            style={{ marginLeft: isPlaying ? 0 : 2 }}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Forward 10 seconds"
          hitSlop={8}
          onPress={() => onSkip(SKIP_MS)}
          className="h-10 w-10 items-center justify-center rounded-full"
          style={{ backgroundColor: CHIP_BG }}
        >
          <Ionicons name="play-forward" size={17} color={Colors.white} />
        </Pressable>
      </View>

      <View className="flex-row items-center gap-2.5">
        {/* Min width rather than fixed: an hour-long recording reads "1:12:23", which a 42px box
            could not hold. Both labels reserve the same space so the track does not shift as the
            elapsed value crosses a digit boundary. */}
        <Text className="font-sans-medium text-[12px] text-white" style={{ minWidth: LABEL_WIDTH }}>
          {formatClock(positionMs)}
        </Text>

        <View
          className="flex-1"
          style={{ paddingVertical: TRACK_HIT_PADDING }}
          onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
          {...responder.panHandlers}
        >
          <View
            style={{
              height: TRACK_HEIGHT,
              borderRadius: TRACK_HEIGHT / 2,
              backgroundColor: TRACK_BG,
            }}
          >
            <View
              style={{
                width: `${progress * 100}%`,
                height: TRACK_HEIGHT,
                borderRadius: TRACK_HEIGHT / 2,
                backgroundColor: Colors.white,
              }}
            />
          </View>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: TRACK_HIT_PADDING + TRACK_HEIGHT / 2 - KNOB_SIZE / 2,
              left: Math.max(0, progress * trackWidth - KNOB_SIZE / 2),
              height: KNOB_SIZE,
              width: KNOB_SIZE,
              borderRadius: KNOB_SIZE / 2,
              backgroundColor: Colors.white,
            }}
          />
        </View>

        <Text
          className="text-right font-sans-medium text-[12px] text-white"
          style={{ minWidth: LABEL_WIDTH }}
        >
          {formatClock(durationMs)}
        </Text>
      </View>
    </View>
  );
}
