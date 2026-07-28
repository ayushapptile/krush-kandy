import { Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { isWaitlist, variantForValue, type OptionSelection } from '@/features/pdp/variants';
import type { ProductOption, ProductVariant } from '@/store/api/mappers/media.mapper';

const CHIP_SIZE = 44;

type Props = {
  options: ProductOption[];
  variants: ProductVariant[];
  selection: OptionSelection;
  onSelect: (optionName: string, value: string) => void;
};

export function VariantSelector({ options, variants, selection, onSelect }: Props) {
  // Single-variant products have no real option to choose (the placeholder "Title"
  // option is dropped upstream), so there is nothing to render.
  if (options.length === 0) return null;

  return (
    <View className="gap-[16px]">
      {options.map((option) => (
        <View key={option.name} className="gap-[10px]">
          {/* Production switches the prompt to the chosen value, e.g. "Size: 3". */}
          <Text className="text-base text-ink">
            {selection[option.name]
              ? `${option.name}: ${selection[option.name]}`
              : `Select a ${option.name.toLowerCase()}`}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-[10px] pr-[16px]"
          >
            {option.values.map((value) => {
              const isSelected = selection[option.name] === value;
              // Stock is per combination: the count under a Size reflects the colour
              // that is currently selected, and vice versa.
              const variant = variantForValue(variants, selection, option.name, value);
              const soldOut = isWaitlist(variant);

              return (
                <View key={value} className="items-center gap-[6px]">
                  {/* Sold-out values stay selectable — production lets you pick one and
                      then offers the waitlist instead of Add to Cart. */}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${option.name} ${value}${soldOut ? ', waitlist' : ''}`}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => onSelect(option.name, value)}
                    className={`items-center justify-center rounded-full border px-[14px] active:opacity-70 ${
                      isSelected ? 'border-brand bg-brand' : 'border-control'
                    }`}
                    // Short values render as a circle; longer ones (colour names) grow
                    // into a pill rather than overflowing.
                    style={{ minWidth: CHIP_SIZE, height: CHIP_SIZE }}
                  >
                    <Text
                      className={`text-base ${
                        isSelected ? 'font-sans-semibold text-white' : 'text-ink'
                      }`}
                    >
                      {value}
                    </Text>
                  </Pressable>

                  <Text className="text-xs text-muted">
                    {soldOut
                      ? 'Waitlist'
                      : variant?.quantityAvailable !== null &&
                          variant?.quantityAvailable !== undefined
                        ? `${variant.quantityAvailable} Left`
                        : ''}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        </View>
      ))}
    </View>
  );
}
