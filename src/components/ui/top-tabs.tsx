import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/ui/text';

export type TopTabItem = {
  id: string;
  label: string;
};

type Props = {
  tabs: TopTabItem[];
  activeId: string;
  onChange: (id: string) => void;
};

export function TopTabs({ tabs, activeId, onChange }: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const offsets = useRef<Record<string, number>>({});

  useEffect(() => {
    const x = offsets.current[activeId];
    if (x !== undefined) {
      scrollRef.current?.scrollTo({ x: Math.max(0, x - 48), animated: true });
    }
  }, [activeId]);

  return (
    <View className="flex-row items-center border-b border-line bg-white">
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="items-center px-1"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
              onLayout={(event) => {
                offsets.current[tab.id] = event.nativeEvent.layout.x;
              }}
              onPress={() => onChange(tab.id)}
              className="px-3 pt-2.5"
            >
              <Text
                numberOfLines={1}
                className={`text-lg ${isActive ? 'font-sans-semibold text-brand' : 'font-sans-medium text-ink'}`}
              >
                {tab.label}
              </Text>
              <View
                className={`mt-2 h-[3px] rounded-full ${isActive ? 'bg-brand' : 'bg-transparent'}`}
              />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
