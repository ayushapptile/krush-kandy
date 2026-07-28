import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Colors } from '@/theme';

type Banner = { heading: string; handle: string; image: string };

/**
 * The "Portrait Banner Carousel" section of the published Krush Kandy home page: tall promo
 * cards, each opening a collection. Headings and imagery read from the app config; dynamic
 * bindings were resolved to concrete handles and verified against the storefront.
 */
const BANNERS: Banner[] = [
  {
    heading: 'New Arrivals',
    handle: 'new-arrivals',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/files/008A5726_1080x1080.jpg?v=1775775412',
  },
  {
    heading: 'New Jewelry',
    handle: 'jewelry',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/collections/Jewelry_7862813a-45a1-4870-b936-3648b19d44e5.png?v=1751906277',
  },
  {
    heading: 'Trending Now: Kimonos',
    handle: 'womens-kimono-cardigan',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/collections/IMG_8941_625650a0-a890-4660-8de2-078976600034.jpg?v=1751906323',
  },
  {
    heading: 'The Perfect Denim',
    handle: 'denim-jeans',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/collections/stripe_tank_top_outfit_ideas_classic_timeless_chic_comfy_outfit_ideas_leopard_slides_with_stripe_-19_edea8c0b-8bb8-4186-9653-0ae8f151ca1b.jpg?v=1751906327',
  },
  {
    heading: 'Boho Collection',
    handle: 'boho-clothing',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/collections/boho_outfit_idea_mineral_wash_pants_rust_with_denim_blue_chambray_vest_fashion_look-13_2c4606a9-a187-42c0-8f6e-983d27c651e1.jpg?v=1751906316',
  },
  {
    heading: 'Trending Prints',
    handle: 'florals',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/collections/ee03cea1107ac1340740e40ab082d207567cb6e807a127ec0e21f6f564be217e_9b06715e-84fa-427a-a364-524ddae1ee21.webp?v=1751906277',
  },
  {
    heading: 'New Collections',
    handle: 'peek-a-chic-mesh-tops',
    image:
      'https://cdn.shopify.com/s/files/1/0085/1214/3457/collections/008A9680_178fb090-1cc7-41ed-9da6-9647d49605c9.png?v=1751906277',
  },
];

const CARD_W = 240;
const CARD_H = 320;

export function PortraitBannerCarousel() {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-[12px] px-[16px] py-[8px]"
    >
      {BANNERS.map((banner) => (
        <Pressable
          key={banner.handle}
          accessibilityRole="button"
          accessibilityLabel={banner.heading}
          onPress={() =>
            router.push({ pathname: '/collection/[handle]', params: { handle: banner.handle } })
          }
          className="overflow-hidden rounded-[16px] bg-surface active:opacity-90"
          style={{ width: CARD_W, height: CARD_H }}
        >
          <Image source={{ uri: banner.image }} style={{ flex: 1 }} contentFit="cover" />
          {/* Caption bar over the image bottom, matching the app's promo cards. */}
          <View className="absolute bottom-0 left-0 right-0 flex-row items-center justify-between bg-scrim px-[14px] py-[12px]">
            <Text className="flex-1 text-base font-sans-bold text-white" numberOfLines={1}>
              {banner.heading}
            </Text>
            <Ionicons name="arrow-forward" size={18} color={Colors.white} />
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}
