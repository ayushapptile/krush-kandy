import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { getPushPermission, requestPushPermission } from '@/features/account/push-permission';
import { captureError } from '@/lib/log';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { markPushPromptSeen, setNotificationsEnabled } from '@/store/slices/app.slice';
import { Colors } from '@/theme';

const BENEFITS: { icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
  { icon: 'radio-outline', label: 'Never miss a live sale' },
  { icon: 'ribbon-outline', label: 'Exclusive offers and coupons' },
  { icon: 'shirt-outline', label: 'Alerts for new product drops' },
];

/**
 * Production's launch-time "Don't Miss Out" prompt, with two departures.
 *
 * It is shown **once ever** rather than on every cold start — production re-asks after
 * "Remind Me Later", which is what makes it feel like nagging.
 *
 * It is also gated on the OS still being willing to show a dialog. Production shows this even
 * once POST_NOTIFICATIONS is permanently denied, where its primary button cannot do anything.
 */
export function PushPrompt() {
  const dispatch = useAppDispatch();
  const seen = useAppSelector((state) => state.app.pushPromptSeen);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (seen) return;
    getPushPermission()
      .then((permission) => setVisible(permission === 'undetermined'))
      .catch((error) => captureError(error, { scope: 'push-prompt-check' }));
  }, [seen]);

  // Dismissed before the request resolves so the OS dialog is not stacked on top of this one.
  function dismiss() {
    setVisible(false);
    dispatch(markPushPromptSeen());
  }

  async function enable() {
    dismiss();
    try {
      const permission = await requestPushPermission();
      dispatch(setNotificationsEnabled(permission === 'granted'));
    } catch (error) {
      captureError(error, { scope: 'push-permission-request' });
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismiss}>
      <View className="flex-1 items-center justify-center bg-backdrop px-[24px]">
        <View className="w-full items-center rounded-[8px] bg-white px-[24px] py-[32px]">
          <Ionicons name="notifications-outline" size={52} color={Colors.ink} />

          <Text className="pt-[16px] text-3xl font-sans-bold text-ink">Don&rsquo;t Miss Out</Text>
          <Text className="pt-[12px] text-center text-base text-ink">
            Enable notifications to stay up to date, including:
          </Text>

          <View className="self-stretch py-[16px]">
            {BENEFITS.map((benefit) => (
              <View key={benefit.label} className="flex-row items-center gap-[16px] py-[12px]">
                <Ionicons name={benefit.icon} size={24} color={Colors.ink} />
                <Text className="flex-1 text-base text-ink">{benefit.label}</Text>
              </View>
            ))}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Turn on notifications"
            onPress={() => void enable()}
            className="items-center self-stretch rounded-[8px] bg-brand py-[16px] active:opacity-80"
          >
            <Text className="text-lg font-sans-semibold text-white">Turn on notifications</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remind Me Later"
            onPress={dismiss}
            className="items-center self-stretch py-[20px] active:opacity-60"
          >
            <Text className="text-lg text-ink">Remind Me Later</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
