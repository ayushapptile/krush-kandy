import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { ClipProduct } from '@/features/clips/types';

type Props = {
  product: ClipProduct;
  onBuy: () => void;
};

/**
 * The linked-product bar over the video. Production labels the button "Buy" even though it
 * opens the variant sheet rather than checking out — kept as-is to match.
 */
export function ClipProductCard({ product, onBuy }: Props) {
  return (
    <View className="absolute bottom-[16px] left-[16px] right-[84px] flex-row items-center gap-[12px] rounded-[8px] border border-on-dark-border bg-scrim p-[8px]">
      <Image
        source={product.images[0] ? { uri: product.images[0] } : undefined}
        style={{ width: 56, height: 72, borderRadius: 4 }}
        contentFit="cover"
        transition={120}
      />
      <View className="flex-1">
        <Text numberOfLines={2} className="text-base font-sans-semibold leading-[20px] text-white">
          {product.title}
        </Text>
        <Text className="pt-[2px] text-base font-sans-bold text-white">{product.price}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Buy ${product.title}`}
        onPress={onBuy}
        className="h-[52px] w-[52px] items-center justify-center rounded-full bg-brand active:opacity-80"
      >
        <Text className="text-sm font-sans-bold text-white">Buy</Text>
      </Pressable>
    </View>
  );
}
