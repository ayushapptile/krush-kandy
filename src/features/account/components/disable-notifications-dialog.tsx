import { Modal, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';

type Props = {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * Production only confirms turning notifications *off*, and does it with stacked full-width
 * buttons rather than the side-by-side pair the logout prompt uses.
 */
export function DisableNotificationsDialog({ visible, onCancel, onConfirm }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        className="flex-1 items-center justify-center bg-backdrop px-[32px]"
        onPress={onCancel}
      >
        <Pressable
          className="w-full gap-[20px] rounded-[16px] bg-white p-[24px]"
          onPress={() => {}}
        >
          <Text className="text-center text-lg leading-[26px] text-ink">
            Do you want to disable general notifications?
          </Text>

          <View className="gap-[10px]">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Disable General Notifications"
              onPress={onConfirm}
              className="items-center rounded-[8px] bg-brand py-[14px] active:opacity-80"
            >
              <Text className="text-base font-sans-semibold text-white">
                Disable General Notifications
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel"
              onPress={onCancel}
              className="items-center rounded-[8px] bg-surface py-[14px] active:opacity-70"
            >
              <Text className="text-base font-sans-semibold text-muted">Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
