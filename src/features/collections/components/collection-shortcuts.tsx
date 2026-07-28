import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView } from 'react-native';

import { Text } from '@/components/ui/text';

type Shortcut = { title: string; handle: string; image: string };

/**
 * The circular category row on Home, mirroring the published Krush Kandy app's shortcut
 * strip (titles, order and imagery read from its config). Each opens the collection.
 */
const SHORTCUTS: Shortcut[] = [
  {
    title: "🌸 Catherine's VIP Warehouse",
    handle: '🌸-catherines-vip-warehouse-sale-7-14',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/files/008A9852_1080x1080.jpg?v=1758152068',
  },
  {
    title: 'New Arrivals',
    handle: 'new-arrivals',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/files/008A5838_1080x1080.jpg?v=1775775412',
  },
  {
    title: 'Jewelry',
    handle: 'jewelry',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/collections/Jewelry_7862813a-45a1-4870-b936-3648b19d44e5.png?v=1751906277',
  },
  {
    title: 'Tops',
    handle: 'trendy-tops-women',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/collections/Untitled_design_49_28eec1ce-b700-483a-bce0-ab360b49d6d8.png?v=1751906281',
  },
  {
    title: 'All Bottoms',
    handle: 'bottoms',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/collections/Untitled_design_51_89c672e1-614a-4445-8924-ba60f1b62c51.png?v=1751906284',
  },
  {
    title: 'Athleisure Wear',
    handle: 'athleisure-wear',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/files/ChatGPTImageApr30_2026_12_59_07AM_1080x1080.png?v=1777576668',
  },
  {
    title: 'Graphic Tees',
    handle: 'graphic-tees',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/collections/IMG_4548_1c86cf06-73a1-4764-951b-0440e3148ddf.jpg?v=1751906347',
  },
  {
    title: 'Shoes',
    handle: 'trendy-shoes-for-women',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/collections/IMG_4418_4d40bc96-dc37-4851-b13f-cded3ca2f766.jpg?v=1751906274',
  },
  {
    title: 'Sale',
    handle: 'sale',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/files/008A3564_1080x1080.jpg?v=1760742767',
  },
];

const SIZE = 72;

export function CollectionShortcuts() {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-[16px] px-[16px] py-[8px]"
    >
      {SHORTCUTS.map((shortcut) => (
        <Pressable
          key={shortcut.handle}
          accessibilityRole="button"
          accessibilityLabel={shortcut.title}
          onPress={() =>
            router.push({
              pathname: '/collection/[handle]',
              params: { handle: shortcut.handle },
            })
          }
          className="items-center active:opacity-70"
          style={{ width: SIZE }}
        >
          <Image
            source={{ uri: shortcut.image }}
            style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2 }}
            contentFit="cover"
          />
          <Text className="mt-[6px] text-center text-xs text-ink" numberOfLines={2}>
            {shortcut.title}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
