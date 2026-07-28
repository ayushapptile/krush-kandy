import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

const FIELD_BG = 'rgba(0,0,0,0.45)';

type Props = {
  canComment: boolean;
  canReact: boolean;
  canShop: boolean;
  sending: boolean;
  reactionsOpen: boolean;
  onOpenShop: () => void;
  onSendComment: (text: string) => void;
  onToggleReactions: () => void;
};

export function LiveBottomBar({
  canComment,
  canReact,
  canShop,
  sending,
  reactionsOpen,
  onOpenShop,
  onSendComment,
  onToggleReactions,
}: Props) {
  const [draft, setDraft] = useState('');
  const trimmed = draft.trim();

  function submit() {
    if (!trimmed || sending) return;
    onSendComment(trimmed);
    setDraft('');
  }

  return (
    <View className="flex-row items-center gap-2 px-3">
      {canShop && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Shop products from this stream"
          onPress={onOpenShop}
          className="h-11 flex-row items-center gap-1.5 rounded-full bg-white px-3.5 active:opacity-90"
          hitSlop={6}
        >
          <Ionicons name="bag-handle-outline" size={20} color={Colors.ink} />
          <Text className="font-sans-semibold text-[15px] text-ink">Shop</Text>
        </Pressable>
      )}

      {canComment && (
        <View
          className="h-11 flex-1 flex-row items-center rounded-full px-4"
          style={{ backgroundColor: FIELD_BG }}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={submit}
            placeholder="Add a Comment ..."
            placeholderTextColor="rgba(255,255,255,0.65)"
            returnKeyType="send"
            editable={!sending}
            className="flex-1 font-sans text-[15px] text-white"
            style={{ paddingVertical: 0 }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send comment"
            hitSlop={8}
            onPress={submit}
            disabled={!trimmed || sending}
            style={{ opacity: trimmed && !sending ? 1 : 0.45 }}
          >
            <Ionicons name="send" size={19} color={Colors.white} />
          </Pressable>
        </View>
      )}

      {canReact && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reactions"
          accessibilityState={{ expanded: reactionsOpen }}
          hitSlop={8}
          onPress={onToggleReactions}
          className="h-11 w-11 items-center justify-center rounded-full"
          style={{ backgroundColor: reactionsOpen ? 'rgba(255,255,255,0.22)' : 'transparent' }}
        >
          <Ionicons
            name={reactionsOpen ? 'happy' : 'happy-outline'}
            size={26}
            color={Colors.white}
          />
        </Pressable>
      )}
    </View>
  );
}
