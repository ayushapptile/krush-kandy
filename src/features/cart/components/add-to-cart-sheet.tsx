import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { formatMoney } from '@/lib/format';
import { sizedImageUrl } from '@/lib/image';
import { Colors } from '@/theme';

// Thumbnails render at 96dp.
const THUMB_WIDTH = 96;

type Props = {
  visible: boolean;
  title: string;
  price: string;
  currencyCode: string;
  imageUrl: string | null;
  onClose: () => void;
  onCheckout: () => void;
};

/**
 * Production's post-add confirmation: bottom sheet with "Success!", the added line, then
 * a filled "Proceed to Checkout" and an outlined "Continue Shopping".
 */
export function AddToCartSheet({
  visible,
  title,
  price,
  currencyCode,
  imageUrl,
  onClose,
  onCheckout,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 justify-end bg-backdrop" onPress={onClose}>
        {/* Stop presses inside the sheet from dismissing it. */}
        <Pressable
          className="rounded-t-[16px] bg-white"
          style={{ paddingBottom: insets.bottom || 16 }}
          onPress={() => {}}
        >
          <View className="flex-row items-center justify-between px-[16px] py-[16px]">
            <View className="w-[32px]" />
            <Text className="text-xl font-sans-semibold text-ink">Success!</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              hitSlop={8}
              onPress={onClose}
              className="h-[32px] w-[32px] items-center justify-center rounded-full bg-surface active:opacity-70"
            >
              <Ionicons name="close" size={18} color={Colors.muted} />
            </Pressable>
          </View>

          <View className="h-[1px] bg-line" />

          <View className="flex-row items-center gap-[16px] p-[16px]">
            {imageUrl ? (
              <Image
                source={{ uri: sizedImageUrl(imageUrl, THUMB_WIDTH) ?? undefined }}
                style={{
                  width: THUMB_WIDTH,
                  height: THUMB_WIDTH,
                  borderRadius: 8,
                  backgroundColor: Colors.surface,
                }}
                contentFit="cover"
                transition={150}
                cachePolicy="memory-disk"
              />
            ) : (
              <View className="h-[96px] w-[96px] rounded-[8px] bg-surface" />
            )}
            <View className="flex-1 gap-[6px]">
              <Text className="text-base leading-6 text-ink" numberOfLines={2}>
                {title}
              </Text>
              <Text className="text-base font-sans-bold text-ink">
                {formatMoney(price, currencyCode)}
              </Text>
            </View>
          </View>

          <View className="h-[1px] bg-line" />

          <View className="gap-[12px] p-[16px]">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Proceed to Checkout"
              onPress={onCheckout}
              className="h-[52px] items-center justify-center rounded-[26px] bg-brand active:opacity-80"
            >
              <Text className="text-base font-sans-semibold text-white">Proceed to Checkout</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue Shopping"
              onPress={onClose}
              className="h-[52px] items-center justify-center rounded-[26px] border border-brand bg-white active:opacity-70"
            >
              <Text className="text-base font-sans-semibold text-brand">Continue Shopping</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
