import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { CartLineRow, useCart, useCheckout } from '@/features/cart';
import { useCartAssistOnFocus } from '@/features/cart/cart-assist';
import { formatMoney } from '@/lib/format';
import { Colors } from '@/theme';

export default function CartScreen() {
  // Never show a cart the shopper has since changed elsewhere — this is the screen they check
  // out from.
  useCartAssistOnFocus();
  const insets = useSafeAreaInsets();
  const { cart, isLoading, isMutating, setQuantity, removeItem } = useCart();
  const { openCheckout } = useCheckout();

  const isEmpty = cart.lines.length === 0;

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      {/* No back chevron: Cart is a bottom tab now, not a pushed screen. */}
      <View className="flex-row items-center px-[16px] py-[12px]">
        <Text className="text-xl font-sans-bold text-ink">
          Your Cart{cart.totalQuantity > 0 ? ` (${cart.totalQuantity})` : ''}
        </Text>
      </View>

      <View className="h-[1px] bg-line" />

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={Colors.brand} />
        </View>
      ) : isEmpty ? (
        <View className="flex-1 items-center justify-center gap-[16px] p-[24px]">
          <Ionicons name="cart-outline" size={48} color={Colors.control} />
          <Text className="text-base text-muted">Your cart is empty.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/')}
            className="h-[48px] items-center justify-center rounded-[24px] bg-brand px-[24px] active:opacity-80"
          >
            <Text className="text-base font-sans-semibold text-white">Start shopping</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={cart.lines}
          keyExtractor={(line) => line.id}
          renderItem={({ item }) => (
            <CartLineRow
              line={item}
              disabled={isMutating}
              onChangeQuantity={setQuantity}
              onRemove={removeItem}
            />
          )}
        />
      )}

      {!isEmpty && (
        <View
          className="border-t border-line bg-white"
          style={{ paddingBottom: insets.bottom || 16 }}
        >
          <View className="flex-row items-center justify-between px-[16px] py-[16px]">
            <Text className="text-base text-muted">Subtotal</Text>
            <Text className="text-xl font-sans-bold text-ink">
              {formatMoney(cart.subtotal, cart.currencyCode)}
            </Text>
          </View>

          <View className="px-[16px]">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Checkout"
              disabled={isMutating || !cart.checkoutUrl}
              onPress={() => void openCheckout()}
              className={`h-[52px] items-center justify-center rounded-[26px] bg-brand active:opacity-80 ${
                isMutating ? 'opacity-60' : ''
              }`}
            >
              <Text className="text-base font-sans-semibold text-white">Checkout</Text>
            </Pressable>
            <Text className="pt-[8px] text-center text-xs text-muted">
              Shipping and taxes calculated at checkout
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}
