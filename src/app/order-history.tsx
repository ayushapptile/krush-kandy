import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/ui/empty-state';
import { Text } from '@/components/ui/text';
import { OrderRow, SettingsHeader, useAccount } from '@/features/account';
import { useGetOrderHistoryQuery } from '@/store/api/customer-account.api';
import type { OrderSummary } from '@/store/api/mappers/order.mapper';
import { Colors } from '@/theme';

// The order id is a gid with slashes and sometimes a query string, so it has to be
// encoded to survive the route path.
function openOrder(order: OrderSummary) {
  router.push({ pathname: '/order/[id]', params: { id: encodeURIComponent(order.id) } });
}

export default function OrderHistoryScreen() {
  const insets = useSafeAreaInsets();
  const { isLoggedIn, isResolving, signIn } = useAccount();
  const { data, isLoading, error, refetch } = useGetOrderHistoryQuery(undefined, {
    skip: !isLoggedIn,
  });

  // On focus rather than on mount: an order placed in-app should appear when the buyer
  // comes back to this screen. Guarded — refetch on a skipped query would fire tokenless.
  useFocusEffect(
    useCallback(() => {
      if (isLoggedIn) refetch();
    }, [isLoggedIn, refetch])
  );

  let body;
  if (isResolving || isLoading) {
    body = (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator color={Colors.brand} />
      </View>
    );
  } else if (!isLoggedIn) {
    body = (
      <EmptyState
        icon="cube-outline"
        title="Sign in to view your orders"
        message="Your order history will appear here once you sign in."
        actionLabel="Sign In"
        onAction={() => void signIn()}
      />
    );
  } else if (error) {
    body = (
      <View className="flex-1 items-center justify-center gap-3 p-6">
        <Text className="text-base text-muted">Couldn&apos;t load your orders</Text>
        <Pressable className="rounded-lg bg-brand px-6 py-2.5 active:opacity-80" onPress={refetch}>
          <Text className="text-base font-sans-semibold text-white">Retry</Text>
        </Pressable>
      </View>
    );
  } else if (!data || data.orders.length === 0) {
    body = (
      <EmptyState
        icon="cube-outline"
        title="No orders yet"
        message="When you place an order, it will show up here."
        actionLabel="Start Shopping"
        onAction={() => router.replace('/')}
      />
    );
  } else {
    body = (
      <FlatList
        data={data.orders}
        keyExtractor={(order) => order.id}
        renderItem={({ item }) => <OrderRow order={item} onPress={openOrder} />}
        contentContainerClassName="pb-[24px]"
        showsVerticalScrollIndicator={false}
      />
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <SettingsHeader title="Order History" />
        {body}
      </View>
    </>
  );
}
