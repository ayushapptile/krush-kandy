import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

type Props = {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Centred confirm dialog, matching production's logout prompt. */
export function ConfirmLogoutDialog({ visible, onCancel, onConfirm }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        className="flex-1 items-center justify-center bg-backdrop px-[32px]"
        onPress={onCancel}
      >
        <Pressable
          className="w-full items-center gap-[12px] rounded-[16px] bg-white p-[24px]"
          onPress={() => {}}
        >
          <View className="h-[56px] w-[56px] items-center justify-center rounded-full bg-brand-soft">
            <Ionicons name="log-out-outline" size={26} color={Colors.brand} />
          </View>

          <Text className="text-xl font-sans-bold text-ink">Confirm Logout</Text>
          <Text className="text-center text-base leading-6 text-muted">
            Are you sure you want to log out? Sign in again to access your orders and waitlist.
          </Text>

          <View className="mt-[8px] flex-row gap-[12px] self-stretch">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel"
              onPress={onCancel}
              className="flex-1 items-center rounded-[8px] bg-surface py-[14px] active:opacity-70"
            >
              <Text className="text-base font-sans-semibold text-muted">Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Logout"
              onPress={onConfirm}
              className="flex-1 items-center rounded-[8px] bg-brand py-[14px] active:opacity-80"
            >
              <Text className="text-base font-sans-semibold text-white">Logout</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
