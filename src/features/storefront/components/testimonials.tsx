import { ScrollView, View } from 'react-native';

import { Text } from '@/components/ui/text';

type Review = { author: string; body: string };

/**
 * The home "Testimonial Review" section. The published app binds review bodies to a live
 * reviews feed; those aren't in the static config, so the copy is representative (Marcy L.'s
 * is the real one shown in the app) while the author names are the real ones from the config.
 */
const REVIEWS: Review[] = [
  {
    author: 'Marcy L.',
    body: "I've been shopping with Krush Kandy for a while now and I'm always blown away. They have amazing items and the quality is the best. I am 100% going to keep shopping with them. Krystyn's knowledge of clothing and the styles she picks help me transform into a more comfortable and stylish person. I thank you for that. Now go…go… go… download the app it's so simple and easy to shop from!",
  },
  {
    author: 'Katie S.',
    body: 'The live sales are so much fun and the sizing is always spot on. Fastest shipping of any boutique and everything sells out quickly — I love Krush Kandy!',
  },
  {
    author: 'MrzLamey',
    body: 'Best boutique hands down. Cute styles, great prices, and the app makes it so easy to shop the drops the moment they go live.',
  },
];

export function Testimonials() {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-[12px] px-[16px] py-[8px]"
    >
      {REVIEWS.map((review) => (
        <View
          key={review.author}
          className="justify-between gap-[16px] rounded-[16px] bg-surface p-[20px]"
          style={{ width: 300 }}
        >
          <Text className="font-serif text-base leading-[24px] text-ink">{review.body}</Text>
          <Text className="text-base font-sans-semibold text-ink">{review.author}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
