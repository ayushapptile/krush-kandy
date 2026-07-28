import { Ionicons } from '@expo/vector-icons';
import { TextInput, View, type TextInputProps } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

// Production puts the icon in a fixed gutter outside the field, so the boxes stay aligned
// whether or not a row has one — Last Name doesn't.
const ICON_COLUMN = 44;

type Props = {
  icon?: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  onChangeText?: (value: string) => void;
  /** A read-only field is tinted and muted, so it reads as locked rather than merely empty. */
  editable?: boolean;
} & Pick<TextInputProps, 'placeholder' | 'keyboardType' | 'autoCapitalize' | 'autoComplete'>;

export function ProfileField({
  icon,
  label,
  value,
  onChangeText,
  editable = true,
  ...inputProps
}: Props) {
  return (
    <View className="flex-row items-center">
      <View style={{ width: ICON_COLUMN }}>
        {!!icon && <Ionicons name={icon} size={26} color={Colors.brand} />}
      </View>

      <View
        className={`flex-1 rounded-[8px] border border-line px-[14px] pb-[8px] pt-[8px] ${
          editable ? '' : 'bg-surface'
        }`}
      >
        <Text className="text-xs text-muted">{label}</Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          editable={editable}
          placeholderTextColor={Colors.control}
          className={`font-sans text-base ${editable ? 'text-ink' : 'text-muted'}`}
          style={{ paddingVertical: 4, paddingHorizontal: 0 }}
          {...inputProps}
        />
      </View>
    </View>
  );
}
