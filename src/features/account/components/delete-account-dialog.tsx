import { useEffect, useState } from 'react';
import { Modal, Pressable, TextInput, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

/**
 * Production gates deletion behind typing this exact word, which is the whole point of the
 * dialog — the confirmation has to be deliberate, not a mistap. Compared case-sensitively,
 * as production's own button stays disabled for lowercase.
 */
const CONFIRM_WORD = 'DELETE';

type Props = {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteAccountDialog({ visible, onCancel, onConfirm }: Props) {
  const [typed, setTyped] = useState('');

  // Reopening must not inherit a previously satisfied confirmation.
  useEffect(() => {
    if (!visible) setTyped('');
  }, [visible]);

  const canDelete = typed === CONFIRM_WORD;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        className="flex-1 items-center justify-center bg-overlay px-[24px]"
        onPress={onCancel}
      >
        <Pressable className="w-full rounded-[24px] bg-white p-[24px]" onPress={() => {}}>
          <Text className="text-center text-xl font-sans-bold text-danger">
            Warning: Do you want to delete your account?
          </Text>

          <Text className="mt-[16px] text-center text-base leading-[24px] text-muted">
            Are you sure you want to delete your account? You will lose all your information such as{' '}
            <Text className="font-sans-bold text-ink">Order History</Text> and{' '}
            <Text className="font-sans-bold text-ink">Wishlist Items</Text>.
          </Text>

          <Text className="mt-[16px] text-center text-base leading-[24px] text-danger">
            Once the account is deleted, it cannot be undone.
          </Text>

          <TextInput
            value={typed}
            onChangeText={setTyped}
            placeholder={`Type "${CONFIRM_WORD}" to confirm deletion`}
            placeholderTextColor={Colors.control}
            autoCapitalize="characters"
            autoCorrect={false}
            className="mt-[20px] rounded-[8px] border border-line px-[16px] py-[14px] font-sans text-base text-ink"
          />

          <View className="mt-[16px] h-[1px] bg-line" />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete Account"
            accessibilityState={{ disabled: !canDelete }}
            disabled={!canDelete}
            onPress={onConfirm}
            className={`mt-[16px] items-center rounded-[8px] py-[16px] ${
              canDelete ? 'bg-danger active:opacity-80' : 'bg-hairline'
            }`}
          >
            <Text
              className={`text-base font-sans-semibold ${canDelete ? 'text-white' : 'text-muted'}`}
            >
              Delete Account
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            onPress={onCancel}
            className="mt-[8px] items-center py-[16px] active:opacity-70"
          >
            <Text className="text-base font-sans-semibold text-danger">Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
