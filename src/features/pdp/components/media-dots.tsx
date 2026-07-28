import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Colors } from '@/theme';

// Geometry from the engine's ProductImageVideoSliderPDP widget config.
const DOT_SIZE = 8;
const DOT_GAP = 6;
const PILL_HEIGHT = 32;
const VISIBLE_DOTS = 7;

type Props = {
  count: number;
  activeIndex: number;
  onSelect: (index: number) => void;
};

/** White pill of dots over the slider. Scrolls internally once there are more than 7. */
export function MediaDots({ count, activeIndex, onSelect }: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const stride = DOT_SIZE + DOT_GAP;
  const width = Math.min(count, VISIBLE_DOTS) * stride + 12;

  useEffect(() => {
    const target = Math.max(0, (activeIndex - Math.floor(VISIBLE_DOTS / 2)) * stride);
    scrollRef.current?.scrollTo({ x: target, animated: true });
  }, [activeIndex, stride]);

  if (count <= 1) return null;

  return (
    <View pointerEvents="box-none" className="absolute bottom-[12px] left-0 right-0 items-center">
      <View
        className="flex-row items-center justify-center overflow-hidden bg-white px-[6px]"
        style={{ height: PILL_HEIGHT, borderRadius: PILL_HEIGHT / 2, width }}
      >
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="items-center"
        >
          {Array.from({ length: count }).map((_, index) => {
            const isActive = index === activeIndex;
            const size = isActive ? DOT_SIZE + 2 : DOT_SIZE;
            return (
              <Pressable
                key={index}
                accessibilityRole="button"
                accessibilityLabel={`Go to media ${index + 1}`}
                hitSlop={6}
                onPress={() => onSelect(index)}
                style={{
                  width: size,
                  height: size,
                  borderRadius: size / 2,
                  marginHorizontal: DOT_GAP / 2,
                  backgroundColor: isActive ? Colors.brand : Colors.dotInactive,
                }}
              />
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}
