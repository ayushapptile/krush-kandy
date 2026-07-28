import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { useAccount } from '@/features/account';
import { useCart } from '@/features/cart';
import { captureError } from '@/lib/log';
import { useGetOrderDetailQuery } from '@/store/api/customer-account.api';
import type { OrderDetail } from '@/store/api/mappers/order-detail.mapper';
import { Colors } from '@/theme';

function Card({ children }: { children: React.ReactNode }) {
  return <View className="mx-[16px] mb-[12px] rounded-[16px] bg-white p-[16px]">{children}</View>;
}

function MoneyRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between py-[6px]">
      <Text className="text-base text-ink">{label}</Text>
      <Text className="text-base text-ink">{value}</Text>
    </View>
  );
}

export default function OrderDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = decodeURIComponent(id ?? '');
  const { isLoggedIn, isResolving } = useAccount();
  const {
    data: order,
    isLoading,
    error,
    refetch,
  } = useGetOrderDetailQuery(orderId, {
    skip: !isLoggedIn || !orderId,
  });

  const { cart, addItem } = useCart();
  const [isReordering, setIsReordering] = useState(false);

  // Every line the store still sells goes back in the cart. A variant can be gone since the
  // order (variantId null, or Shopify rejecting a deleted one), so track the cart's quantity
  // and only route to it when something actually landed — otherwise the shopper would arrive
  // at an empty cart with no explanation.
  async function buyAgain(detail: OrderDetail) {
    if (isReordering) return;
    setIsReordering(true);
    const before = cart.totalQuantity;
    let addedAny = false;
    try {
      for (const item of detail.items) {
        if (!item.variantId) continue;
        const updated = await addItem(item.variantId, item.quantity);
        if (updated.totalQuantity > before) addedAny = true;
      }
    } catch (err) {
      captureError(err, { scope: 'order-buy-again', orderId: detail.id });
    } finally {
      setIsReordering(false);
    }
    if (addedAny) router.push('/cart');
    else Alert.alert('Unavailable', 'These items are no longer available to purchase.');
  }

  async function openTracking(url: string) {
    try {
      await Linking.openURL(url);
    } catch (err) {
      captureError(err, { scope: 'order-tracking', orderId });
    }
  }

  let body;
  if (isResolving || isLoading) {
    body = (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator color={Colors.brand} />
      </View>
    );
  } else if (error || !order) {
    body = (
      <View className="flex-1 items-center justify-center gap-3 p-6">
        <Text className="text-base text-muted">Couldn&apos;t load this order</Text>
        <Pressable className="rounded-lg bg-brand px-6 py-2.5 active:opacity-80" onPress={refetch}>
          <Text className="text-base font-sans-semibold text-white">Retry</Text>
        </Pressable>
      </View>
    );
  } else {
    const canBuyAgain = order.items.some((item) => item.variantId);
    body = (
      <ScrollView contentContainerClassName="pb-[32px]" showsVerticalScrollIndicator={false}>
        {canBuyAgain && (
          <View className="mx-[16px] mb-[12px] flex-row justify-end">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buy again"
              disabled={isReordering}
              onPress={() => void buyAgain(order)}
              className="min-w-[110px] items-center rounded-full bg-brand px-[20px] py-[9px] active:opacity-80"
            >
              {isReordering ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <Text className="text-sm font-sans-semibold text-white">Buy again</Text>
              )}
            </Pressable>
          </View>
        )}

        <Card>
          <View className="flex-row items-start gap-[12px]">
            <Ionicons
              name={order.statusTitle === 'Cancelled' ? 'close-circle-outline' : 'checkmark'}
              size={22}
              color={order.statusTitle === 'Cancelled' ? Colors.danger : Colors.ink}
            />
            <View className="flex-1">
              <Text className="text-base font-sans-bold text-ink">{order.statusTitle}</Text>
              <Text className="mt-[2px] text-base leading-[22px] text-ink">
                {order.statusCaption}
              </Text>
              {!!order.date && <Text className="mt-[4px] text-sm text-muted">{order.date}</Text>}
            </View>
          </View>
          {order.tracking.map((info) => (
            <Pressable
              key={info.label}
              accessibilityRole="button"
              accessibilityLabel={`Track shipment ${info.label}`}
              disabled={!info.url}
              onPress={() => info.url && void openTracking(info.url)}
              className="mt-[12px] flex-row items-center justify-between rounded-[12px] bg-brand-soft px-[14px] py-[12px] active:opacity-70"
            >
              <Text className="text-base text-ink">{info.label}</Text>
              {!!info.url && <Ionicons name="open-outline" size={18} color={Colors.brand} />}
            </Pressable>
          ))}
        </Card>

        <Card>
          {order.items.map((item) => (
            <View key={item.id} className="mb-[16px] flex-row gap-[14px]">
              {/* Wrapper is not clipped, so the badge can overhang; only the image is rounded. */}
              <View className="h-[64px] w-[64px]">
                <View className="h-full w-full overflow-hidden rounded-[12px] bg-surface">
                  {item.imageUrl ? (
                    <Image source={{ uri: item.imageUrl }} style={{ flex: 1 }} contentFit="cover" />
                  ) : (
                    <View className="flex-1 items-center justify-center">
                      <Ionicons name="image-outline" size={22} color={Colors.dotInactive} />
                    </View>
                  )}
                </View>
                <View className="absolute -right-[6px] -top-[6px] h-[22px] min-w-[22px] items-center justify-center rounded-full border-2 border-white bg-ink px-[5px]">
                  <Text className="text-xs font-sans-semibold text-white">{item.quantity}</Text>
                </View>
              </View>
              <View className="flex-1">
                <Text className="text-base text-ink">{item.title}</Text>
                {!!item.variantTitle && (
                  <Text className="mt-[2px] text-sm text-muted">{item.variantTitle}</Text>
                )}
                {item.attributes.map((attribute) => (
                  <Text key={attribute} className="mt-[2px] text-sm text-muted">
                    {attribute}
                  </Text>
                ))}
                {!!item.unitPrice && (
                  <Text className="mt-[2px] text-sm text-muted">{item.unitPrice}</Text>
                )}
              </View>
              {!!item.lineTotal && <Text className="text-base text-ink">{item.lineTotal}</Text>}
            </View>
          ))}

          <View className="border-t border-hairline pt-[10px]">
            {!!order.subtotal && (
              <MoneyRow
                label={`Subtotal · ${order.itemCount} item${order.itemCount === 1 ? '' : 's'}`}
                value={order.subtotal}
              />
            )}
            {!!order.discount && (
              <View className="py-[6px]">
                <View className="flex-row items-center justify-between">
                  <Text className="text-base text-ink">Order discount</Text>
                  <Text className="text-base text-ink">-{order.discount}</Text>
                </View>
                {order.discountCodes.map((code) => (
                  <View key={code} className="mt-[2px] flex-row items-center gap-[6px]">
                    <Ionicons name="pricetag-outline" size={14} color={Colors.muted} />
                    <Text className="text-sm text-muted">{code}</Text>
                  </View>
                ))}
              </View>
            )}
            {!!order.shipping && <MoneyRow label="Shipping" value={order.shipping} />}
            {!!order.tax && <MoneyRow label="Tax" value={order.tax} />}
            {!!order.refunded && <MoneyRow label="Refunded" value={`-${order.refunded}`} />}
            <View className="flex-row items-center justify-between py-[6px]">
              <Text className="text-xl font-sans-bold text-ink">Total</Text>
              <View className="flex-row items-baseline gap-[6px]">
                <Text className="text-sm text-muted">{order.currencyCode}</Text>
                <Text className="text-xl font-sans-bold text-ink">{order.total}</Text>
              </View>
            </View>
            {!!order.totalSavings && (
              <View className="flex-row items-center gap-[8px]">
                <Ionicons name="pricetags-outline" size={16} color={Colors.brand} />
                <Text className="text-base font-sans-semibold text-brand">
                  TOTAL SAVINGS {order.totalSavings}
                </Text>
              </View>
            )}
          </View>
        </Card>

        <Card>
          {!!order.email && (
            <View className="flex-row border-b border-hairline pb-[14px]">
              <Text className="w-[120px] text-base text-muted">Contact</Text>
              <Text className="flex-1 text-base text-ink">{order.email}</Text>
            </View>
          )}
          {!!order.shippingAddress && (
            <View
              className={`flex-row pt-[14px] ${order.billingAddress ? 'border-b border-hairline pb-[14px]' : ''}`}
            >
              <Text className="w-[120px] text-base text-muted">Shipping address</Text>
              <View className="flex-1">
                {order.shippingAddress.map((line, index) => (
                  <Text key={index} className="text-base leading-[24px] text-ink">
                    {line}
                  </Text>
                ))}
              </View>
            </View>
          )}
          {!!order.billingAddress && (
            <View className="flex-row pt-[14px]">
              <Text className="w-[120px] text-base text-muted">Billing address</Text>
              <View className="flex-1">
                {order.billingAddress.map((line, index) => (
                  <Text key={index} className="text-base leading-[24px] text-ink">
                    {line}
                  </Text>
                ))}
              </View>
            </View>
          )}
        </Card>
      </ScrollView>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-surface" style={{ paddingTop: insets.top }}>
        <View className="flex-row items-center px-[12px] pb-[12px] pt-[8px]">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/order-history'))}
            className="h-[40px] w-[40px] items-center justify-center active:opacity-60"
          >
            <Ionicons name="arrow-back" size={24} color={Colors.ink} />
          </Pressable>
          <View className="flex-1">
            <Text className="text-xl font-sans-bold text-ink">
              {order ? `Order ${order.name}` : 'Order'}
            </Text>
            {!!order?.date && (
              <Text className="text-sm text-muted">
                {order.statusTitle} {order.date}
              </Text>
            )}
          </View>
        </View>
        {body}
      </View>
    </>
  );
}
