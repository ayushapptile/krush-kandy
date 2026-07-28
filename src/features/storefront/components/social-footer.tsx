import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { captureError } from '@/lib/log';
import { Colors } from '@/theme';

type Social = { icon: keyof typeof Ionicons.glyphMap; label: string; url: string };

// The home "Follow us on" footer. Handles read from the published Krush Kandy app config.
const SOCIALS: Social[] = [
  { icon: 'logo-facebook', label: 'Facebook', url: 'https://www.facebook.com/krushkandyboutique' },
  { icon: 'logo-instagram', label: 'Instagram', url: 'https://instagram.com/krushkandyboutique' },
  { icon: 'logo-tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@krushkandyboutique' },
  {
    icon: 'logo-pinterest',
    label: 'Pinterest',
    url: 'https://www.pinterest.com/krushkandyboutique_/',
  },
];

async function open(url: string) {
  try {
    await Linking.openURL(url);
  } catch (error) {
    captureError(error, { scope: 'social-link', url });
  }
}

export function SocialFooter() {
  return (
    <View className="mt-[8px] items-center gap-[16px] bg-ink px-[16px] py-[28px]">
      <Text className="font-serif-bold text-xl text-white">Follow us on</Text>
      <View className="flex-row gap-[16px]">
        {SOCIALS.map((social) => (
          <Pressable
            key={social.label}
            accessibilityRole="button"
            accessibilityLabel={social.label}
            onPress={() => void open(social.url)}
            className="h-[48px] w-[48px] items-center justify-center rounded-full bg-white active:opacity-70"
          >
            <Ionicons name={social.icon} size={24} color={Colors.ink} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
