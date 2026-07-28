import { View } from 'react-native';

import { Text } from '@/components/ui/text';

// Placeholder for the real wordmark asset. The production logo is custom lettering —
// swap this whole component for an <Image>/SVG when the asset lands; nothing else changes.
// PT Serif matches the published app's heading face; #282828 is its nav text colour.
export function BrandWordmark() {
  return (
    <View
      accessibilityRole="header"
      accessibilityLabel="Krush Kandy"
      className="flex-row items-baseline"
    >
      <Text className="text-xl font-serif-bold tracking-tight text-ink">Krush</Text>
      <Text className="text-xl font-serif-bold tracking-tight text-brand"> Kandy</Text>
    </View>
  );
}
