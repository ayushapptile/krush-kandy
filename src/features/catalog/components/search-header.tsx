import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/icon-button';
import { useCart } from '@/features/cart';
import { Colors } from '@/theme';

type Props = {
  value: string;
  onChangeText: (next: string) => void;
};

/** Back chevron, a pill-shaped search field, and the cart — production's search header. */
export function SearchHeader({ value, onChangeText }: Props) {
  const insets = useSafeAreaInsets();
  const { cart } = useCart();

  return (
    <View className="bg-white" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center gap-[8px] px-[12px] pb-[8px]">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          className="h-[40px] w-[32px] items-center justify-center active:opacity-60"
        >
          <Ionicons name="chevron-back" size={26} color={Colors.ink} />
        </Pressable>

        <View className="h-[48px] flex-1 flex-row items-center gap-[10px] rounded-full border border-control px-[16px]">
          <Ionicons name="search-outline" size={22} color={Colors.ink} />
          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder="Search"
            placeholderTextColor={Colors.muted}
            // Production opens straight onto the keyboard; `search` swaps the return key and
            // the field is already live, so submitting is only a way to dismiss it.
            autoFocus
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            accessibilityLabel="Search products"
            className="h-full flex-1 font-sans text-base text-ink"
          />
          {value.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={8}
              onPress={() => onChangeText('')}
              className="active:opacity-60"
            >
              <Ionicons name="close-circle" size={20} color={Colors.muted} />
            </Pressable>
          )}
        </View>

        <IconButton
          name="cart-outline"
          bordered
          accessibilityLabel="Cart"
          badge={cart.totalQuantity}
          onPress={() => router.push('/cart')}
        />
      </View>
    </View>
  );
}
