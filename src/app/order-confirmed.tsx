import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { useAccount } from '@/features/account';
import { useGetLatestOrderNumberQuery } from '@/store/api/customer-account.api';
import { Colors } from '@/theme';

const CIRCLE_SIZE = 134;

/**
 * Our confirmation, shown instead of Shopify's thank-you page. Checkout replaces itself with
 * this route the moment the order lands, so there is no back path into a spent checkout.
 *
 * The order number is a bonus, not a requirement: it comes from a separate forgiving query,
 * and a guest checkout has no customer to look it up against.
 */
export default function OrderConfirmedScreen() {
  const insets = useSafeAreaInsets();
  const { isLoggedIn, email } = useAccount();
  const { data: orderNumber } = useGetLatestOrderNumberQuery(undefined, { skip: !isLoggedIn });

  return (
    <>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <View
        className="flex-1 items-center justify-center bg-white px-[24px]"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <View
          className="items-center justify-center rounded-full bg-brand-soft"
          style={{ width: CIRCLE_SIZE, height: CIRCLE_SIZE }}
        >
          <Ionicons name="checkmark-circle" size={82} color={Colors.brand} />
        </View>

        <Text className="mt-[24px] text-center text-xl font-sans-bold text-ink">
          Thank you for your order!
        </Text>

        {!!orderNumber && (
          <Text className="mt-[6px] text-center text-base font-sans-semibold text-muted">
            Order #{orderNumber}
          </Text>
        )}

        <Text className="mt-[10px] text-center text-base leading-[22px] text-muted">
          {email
            ? `We've sent your confirmation to ${email}. It's on its way!`
            : "We've emailed your confirmation. It's on its way!"}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue Shopping"
          onPress={() => router.replace('/')}
          className="mt-[28px] h-[46px] w-full max-w-[340px] items-center justify-center rounded-[8px] bg-brand active:opacity-80"
        >
          <Text className="text-base font-sans-semibold text-white">Continue Shopping</Text>
        </Pressable>
      </View>
    </>
  );
}
