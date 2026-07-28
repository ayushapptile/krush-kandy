import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { DescriptionBlock } from '@/store/api/mappers/description';

/**
 * Nested <Text> is how React Native mixes weights in one paragraph — the inner className
 * lands after the base `font-sans`, so `font-sans-bold` wins for that run only.
 */
function BlockText({ block }: { block: DescriptionBlock }) {
  return (
    <Text className="flex-1 text-base leading-6 text-ink">
      {block.spans.map((span, index) => (
        <Text key={index} className={span.bold ? 'font-sans-bold' : ''}>
          {span.text}
        </Text>
      ))}
    </Text>
  );
}

export function ProductDescription({ blocks }: { blocks: DescriptionBlock[] }) {
  if (!blocks.length) return null;

  return (
    <View className="gap-[10px]">
      {blocks.map((block, index) =>
        block.bullet ? (
          // Row rather than an inline "• " so wrapped lines stay indented past the marker.
          <View key={index} className="flex-row gap-[8px] pl-[4px]">
            <Text className="text-base leading-6 text-ink">•</Text>
            <BlockText block={block} />
          </View>
        ) : (
          <BlockText key={index} block={block} />
        )
      )}
    </View>
  );
}
