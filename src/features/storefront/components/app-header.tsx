import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/icon-button';
import { BrandWordmark } from '@/features/storefront/components/brand-wordmark';

/**
 * Top bar per the published Krush Kandy app: the wordmark, then a wishlist (heart) and an
 * account icon. Cart and search live elsewhere (the Cart bottom tab and the on-screen
 * search pill), so they're not repeated here.
 */
type Props = {
  onWishlistPress?: () => void;
  onAccountPress?: () => void;
};

export function AppHeader({ onWishlistPress, onAccountPress }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View className="bg-white" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center px-4 pb-2">
        {/* Equal flex spacers on both sides keep the wordmark centered while the icons
            stay pinned to the right. */}
        <View className="flex-1" />

        <BrandWordmark />

        <View className="flex-1 flex-row items-center justify-end gap-3">
          <IconButton
            name="heart-outline"
            accessibilityLabel="Wishlist"
            onPress={onWishlistPress ?? (() => router.push('/favorites'))}
          />
          <IconButton
            name="person-outline"
            accessibilityLabel="Account"
            onPress={onAccountPress ?? (() => router.push('/account'))}
          />
        </View>
      </View>
    </View>
  );
}
