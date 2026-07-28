import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/icon-button';
import { Text } from '@/components/ui/text';
import {
  AccountRow,
  AccountSection,
  ACCOUNT_LINKS,
  ConfirmLogoutDialog,
  useAccount,
  usePushPermission,
  type AccountLink,
} from '@/features/account';
import { useCart } from '@/features/cart';
import { captureError } from '@/lib/log';
import { Colors } from '@/theme';

const APP_VERSION = 'App Ver: 1.0.2';

// Links open in the system browser rather than an in-app webview, so e.g. the Facebook
// group URL deep-links into the Facebook app.
async function openLink(link: AccountLink) {
  try {
    if (link.href) await Linking.openURL(link.href);
  } catch (error) {
    captureError(error, { scope: 'account-link', label: link.label });
  }
}

export default function AccountScreen() {
  const [logoutVisible, setLogoutVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const { cart } = useCart();
  const { isLoggedIn, name, email, storeCredit, refresh, signIn, signOut } = useAccount();
  const { permission, isEnabled: notificationsEnabled } = usePushPermission();

  // On focus rather than on mount: this screen stays in the stack while the buyer browses,
  // so returning to it would otherwise show a store credit balance from the first visit.
  useFocusEffect(useCallback(() => refresh(), [refresh]));

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        {/* The account screen swaps the storefront header for a plain title bar. */}
        <View className="flex-row items-center px-[12px] py-[8px]">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            className="h-[40px] w-[40px] items-center justify-center active:opacity-60"
          >
            <Ionicons name="chevron-back" size={24} color={Colors.ink} />
          </Pressable>
          <Text className="flex-1 text-center text-lg font-sans-semibold text-ink">My Account</Text>
          <IconButton
            name="cart-outline"
            bordered
            accessibilityLabel="Cart"
            badge={cart.totalQuantity}
            onPress={() => router.push('/cart')}
          />
        </View>

        <ScrollView contentContainerClassName="pb-[32px]" showsVerticalScrollIndicator={false}>
          <View className="items-center gap-[10px] px-[16px] pb-[8px] pt-[24px]">
            {isLoggedIn ? (
              <>
                <Text className="text-xl font-sans-bold text-ink">
                  {name ?? email ?? 'Welcome'}
                </Text>
                <Text className="text-base text-muted">Store Credit: {storeCredit ?? '$0.00'}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Edit Profile"
                  onPress={() => router.push('/edit-profile')}
                  className="mt-[4px] rounded-[8px] bg-brand px-[20px] py-[12px] active:opacity-80"
                >
                  <Text className="text-base font-sans-semibold text-white">Edit Profile</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text className="text-xl font-sans-bold text-ink">You are not signed in.</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sign In"
                  onPress={signIn}
                  className="mt-[4px] rounded-[8px] bg-brand px-[24px] py-[12px] active:opacity-80"
                >
                  <Text className="text-base font-sans-semibold text-white">Sign In</Text>
                </Pressable>
              </>
            )}
          </View>

          {/* Production shows these in both states — only the profile block and Logout differ. */}
          <AccountSection title="Account" />
          <AccountRow
            icon="cube-outline"
            label="Order History"
            onPress={() => router.push('/order-history')}
          />

          <AccountSection title="Settings" />
          {/* The chip is withheld until the permission check resolves rather than defaulted, so
              the row never briefly claims the opposite of what it settles on. */}
          <AccountRow
            icon="notifications-outline"
            label="Notifications"
            chip={permission === null ? undefined : notificationsEnabled ? 'Enabled' : 'Disabled'}
            onPress={() => router.push('/notifications')}
          />

          <AccountSection title="Links" />
          {ACCOUNT_LINKS.map((link) => (
            <AccountRow
              key={link.label}
              icon={link.icon}
              label={link.label}
              onPress={() => void openLink(link)}
            />
          ))}

          {isLoggedIn && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Logout"
              onPress={() => setLogoutVisible(true)}
              className="flex-row items-center gap-[16px] px-[16px] py-[24px] active:opacity-60"
            >
              <Ionicons name="log-out-outline" size={22} color={Colors.logout} />
              <Text className="text-base text-logout">Logout</Text>
            </Pressable>
          )}

          <Text className="pt-[16px] text-center text-xs text-muted">{APP_VERSION}</Text>
        </ScrollView>
      </View>

      <ConfirmLogoutDialog
        visible={logoutVisible}
        onCancel={() => setLogoutVisible(false)}
        onConfirm={() => {
          setLogoutVisible(false);
          void signOut();
        }}
      />
    </>
  );
}
