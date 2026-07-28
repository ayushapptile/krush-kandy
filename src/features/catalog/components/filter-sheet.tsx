import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { chipFilters, findInStockValue, type ShopifyFilter } from '@/features/catalog/filters';
import { Colors } from '@/theme';

type Props = {
  visible: boolean;
  filters: ShopifyFilter[];
  /** Currently applied Shopify filter `input` strings. */
  selected: string[];
  onClose: () => void;
  onApply: (selected: string[]) => void;
};

/** Bottom sheet mirroring production: in-stock checkbox, chip groups, Clear All / Apply. */
export function FilterSheet({ visible, filters, selected, onClose, onApply }: Props) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<string[]>(selected);

  // Reopening should reflect what is actually applied, not the last abandoned edit.
  useEffect(() => {
    if (visible) setDraft(selected);
  }, [visible, selected]);

  const inStock = findInStockValue(filters);
  const groups = chipFilters(filters);
  const isOn = (input: string) => draft.includes(input);
  const toggle = (input: string) =>
    setDraft((current) =>
      current.includes(input) ? current.filter((item) => item !== input) : [...current, input]
    );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 justify-end bg-backdrop-strong" onPress={onClose}>
        <Pressable
          className="max-h-[80%] rounded-t-[16px] bg-white"
          style={{ paddingBottom: insets.bottom || 16 }}
          onPress={() => {}}
        >
          <View className="flex-row items-center justify-between px-[20px] pb-[8px] pt-[20px]">
            <Text className="text-xl font-sans-bold text-ink">Filters</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close filters"
              hitSlop={8}
              onPress={onClose}
              className="h-[32px] w-[32px] items-center justify-center active:opacity-60"
            >
              <Ionicons name="close" size={22} color={Colors.ink} />
            </Pressable>
          </View>

          <ScrollView contentContainerClassName="px-[20px] pb-[16px]">
            {inStock && (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isOn(inStock.input) }}
                onPress={() => toggle(inStock.input)}
                className="flex-row items-center gap-[12px] py-[12px] active:opacity-70"
              >
                <View
                  className={`h-[22px] w-[22px] items-center justify-center rounded-[4px] border ${
                    isOn(inStock.input) ? 'border-brand bg-brand' : 'border-brand'
                  }`}
                >
                  {isOn(inStock.input) && (
                    <Ionicons name="checkmark" size={16} color={Colors.white} />
                  )}
                </View>
                <Text className="text-base text-ink">Show In Stock Only</Text>
              </Pressable>
            )}

            {groups.map((group) => (
              <View key={group.id} className="pt-[12px]">
                <Text className="pb-[10px] text-lg font-sans-bold text-ink">{group.label}</Text>
                <View className="flex-row flex-wrap gap-[10px]">
                  {group.values.map((value) => {
                    const on = isOn(value.input);
                    return (
                      <Pressable
                        key={value.id}
                        accessibilityRole="button"
                        accessibilityLabel={`${group.label} ${value.label}`}
                        accessibilityState={{ selected: on }}
                        onPress={() => toggle(value.input)}
                        className={`rounded-[20px] border px-[16px] py-[9px] active:opacity-70 ${
                          on ? 'border-brand bg-brand' : 'border-control bg-white'
                        }`}
                      >
                        <Text
                          className={`text-sm ${on ? 'font-sans-semibold text-white' : 'text-ink'}`}
                        >
                          {value.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}

            {!inStock && groups.length === 0 && (
              <Text className="py-[24px] text-center text-base text-muted">
                No filters available for this collection.
              </Text>
            )}
          </ScrollView>

          <View className="flex-row gap-[12px] px-[20px] pt-[8px]">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear All"
              onPress={() => setDraft([])}
              className="flex-1 items-center rounded-[24px] border border-brand bg-white py-[14px] active:opacity-70"
            >
              <Text className="text-base font-sans-semibold text-brand">Clear All</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Apply"
              onPress={() => onApply(draft)}
              className="flex-1 items-center rounded-[24px] bg-brand py-[14px] active:opacity-80"
            >
              <Text className="text-base font-sans-semibold text-white">Apply</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
