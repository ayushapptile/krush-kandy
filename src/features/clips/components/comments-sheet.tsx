import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import type { ClipComment } from '@/features/clips/types';
import { Colors } from '@/theme';

type Props = {
  visible: boolean;
  comments: ClipComment[];
  /** Initials for the composer avatar — the signed-in buyer, or null when signed out. */
  authorName: string | null;
  onClose: () => void;
  onSubmit: (body: string) => void;
};

/** "Vicki Thompson" -> "VT"; single names keep one letter, as production does. */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function Avatar({ name }: { name: string }) {
  return (
    <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-on-dark-fill">
      <Text className="text-sm font-sans-semibold text-white">{initials(name)}</Text>
    </View>
  );
}

/**
 * Production's comments sheet: a dark panel over the still-playing clip rather than an opaque
 * screen. Half height so the video stays visible above it.
 *
 * Production also offers a per-comment reply that scopes the composer to a thread. Left out
 * deliberately — threaded replies need somewhere to persist, so the list stays flat.
 */
export function CommentsSheet({ visible, comments, authorName, onClose, onSubmit }: Props) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');

  // Closing abandons whatever was typed rather than carrying it to the next clip.
  useEffect(() => {
    if (!visible) setDraft('');
  }, [visible]);

  function submit() {
    const body = draft.trim();
    if (!body) return;
    onSubmit(body);
    setDraft('');
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        {/* Left clear so the clip above the panel keeps playing at full brightness. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close comments"
          className="flex-1"
          onPress={onClose}
        />

        <View className="h-[50%] bg-sheet-dark">
          <View className="items-center pt-[10px]">
            <View className="h-[4px] w-[44px] rounded-full bg-on-dark-handle" />
          </View>

          <Text className="py-[12px] text-center text-xl font-sans-bold text-white">Comments</Text>
          <View className="h-[1px] bg-on-dark-line" />

          <FlatList
            data={comments}
            keyExtractor={(comment) => comment.id}
            className="flex-1"
            contentContainerClassName="px-[16px] py-[16px] gap-[20px]"
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <Text className="pt-[24px] text-center text-base text-on-dark-muted">
                No comments yet. Be the first!
              </Text>
            }
            renderItem={({ item }) => (
              <View className="gap-[6px]">
                <View className="flex-row items-center gap-[10px]">
                  <Avatar name={item.author} />
                  <Text className="flex-1 text-base font-sans-semibold text-white">
                    {item.author}
                  </Text>
                </View>
                <Text className="text-base leading-[22px] text-white">{item.body}</Text>
              </View>
            )}
          />

          <View
            className="flex-row items-center gap-[10px] border-t border-on-dark-line px-[12px] pt-[10px]"
            style={{ paddingBottom: insets.bottom || 10 }}
          >
            <Avatar name={authorName ?? 'You'} />
            <View className="h-[48px] flex-1 flex-row items-center rounded-full border border-on-dark-border px-[16px]">
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Add a comment…"
                placeholderTextColor={Colors.onDarkMuted}
                accessibilityLabel="Add a comment"
                returnKeyType="send"
                onSubmitEditing={submit}
                className="h-full flex-1 font-sans text-base text-white"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Post comment"
                accessibilityState={{ disabled: !draft.trim() }}
                disabled={!draft.trim()}
                hitSlop={8}
                onPress={submit}
                className="active:opacity-60"
              >
                <Ionicons
                  name="paper-plane-outline"
                  size={22}
                  color={draft.trim() ? Colors.white : Colors.onDarkMuted}
                />
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
