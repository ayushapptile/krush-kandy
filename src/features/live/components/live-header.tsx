import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

/** Controls sit on video, so they carry their own scrim rather than relying on the frame. */
const CHIP_BG = 'rgba(0,0,0,0.45)';

function formatElapsed(ms: number) {
  const total = Math.floor(ms / 1000);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

type Props = {
  elapsedMs: number;
  viewerCount: number;
  muted: boolean;
  cartCount: number;
  showLiveBadge: boolean;
  showViewerCount: boolean;
  onBack: () => void;
  onToggleMute: () => void;
  onOpenCart: () => void;
};

export function LiveHeader({
  elapsedMs,
  viewerCount,
  muted,
  cartCount,
  showLiveBadge,
  showViewerCount,
  onBack,
  onToggleMute,
  onOpenCart,
}: Props) {
  return (
    <View className="flex-row items-center gap-2 px-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close live stream"
        hitSlop={8}
        onPress={onBack}
      >
        <Ionicons name="arrow-back" size={26} color={Colors.white} />
      </Pressable>

      {!showLiveBadge && (
        <View className="rounded-full bg-white px-2.5 py-1">
          <Text className="font-sans-medium text-[13px] text-ink">{formatElapsed(elapsedMs)}</Text>
        </View>
      )}

      {showLiveBadge && (
        <View className="flex-row items-center rounded-full bg-white">
          <View className="flex-row items-center gap-1 rounded-full bg-[#f0323c] py-1 pl-2 pr-3">
            <View className="h-2 w-2 rounded-full bg-white" />
            <Text className="font-sans-bold text-[13px] text-white">LIVE</Text>
          </View>
          <Text className="px-2 font-sans-medium text-[13px] text-ink">
            {formatElapsed(elapsedMs)}
          </Text>
        </View>
      )}

      {showViewerCount && (
        <View
          className="flex-row items-center gap-1 rounded-full px-2 py-1"
          style={{ backgroundColor: CHIP_BG }}
        >
          <Ionicons name="people" size={15} color={Colors.white} />
          <Text className="font-sans-medium text-[13px] text-white">{viewerCount}</Text>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={muted ? 'Unmute stream' : 'Mute stream'}
        hitSlop={6}
        onPress={onToggleMute}
        className="rounded-full p-[7px]"
        style={{ backgroundColor: CHIP_BG }}
      >
        <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={16} color={Colors.white} />
      </Pressable>

      <View className="flex-1" />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={cartCount ? `Cart, ${cartCount} items` : 'Cart'}
        hitSlop={6}
        onPress={onOpenCart}
        className="h-9 w-9 items-center justify-center rounded-full bg-white"
      >
        <Ionicons name="cart-outline" size={19} color={Colors.ink} />
        {cartCount > 0 && (
          <View className="absolute -right-1 -top-1 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1">
            <Text className="font-sans-bold text-[10px] text-white">{cartCount}</Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}
