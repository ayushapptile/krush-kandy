import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import {
  DisableNotificationsDialog,
  PreferenceToggle,
  requestPushPermission,
  SettingsHeader,
  usePushPermission,
} from '@/features/account';
import { captureError } from '@/lib/log';
import { useAppDispatch } from '@/store/hooks';
import { setNotificationsEnabled } from '@/store/slices/app.slice';

const GENERAL_DESCRIPTION =
  'Push notifications about your orders,\ndeliveries, and account on your device.';

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { permission, isEnabled, refresh } = usePushPermission();
  const [confirmVisible, setConfirmVisible] = useState(false);

  /**
   * Turning it on has to clear the OS as well as the preference. A permission the OS will no
   * longer prompt for can only be changed in Settings, so that is where the buyer is sent
   * rather than leaving a switch that silently refuses to move.
   */
  async function enable() {
    if (permission === 'granted') {
      dispatch(setNotificationsEnabled(true));
      return;
    }
    if (permission === 'denied') {
      Alert.alert(
        'Notifications are off',
        'Notifications are turned off for this app in your device settings. Turn them on there to receive updates.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: openSettings },
        ]
      );
      return;
    }
    try {
      const next = await requestPushPermission();
      dispatch(setNotificationsEnabled(next === 'granted'));
    } catch (error) {
      captureError(error, { scope: 'push-permission-request' });
    } finally {
      refresh();
    }
  }

  function openSettings() {
    Linking.openSettings().catch((error) =>
      captureError(error, { scope: 'open-notification-settings' })
    );
  }

  // Only the off direction is confirmed, as production does.
  function toggle(next: boolean) {
    if (next) void enable();
    else setConfirmVisible(true);
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <SettingsHeader title="Notifications" />

        <View className="px-[16px]">
          <Text className="py-[16px] text-2xl font-sans-bold text-ink">
            Notification Preference
          </Text>
          <PreferenceToggle
            label="General"
            description={GENERAL_DESCRIPTION}
            value={isEnabled}
            onValueChange={toggle}
          />
        </View>
      </View>

      <DisableNotificationsDialog
        visible={confirmVisible}
        onCancel={() => setConfirmVisible(false)}
        onConfirm={() => {
          setConfirmVisible(false);
          dispatch(setNotificationsEnabled(false));
        }}
      />
    </>
  );
}
