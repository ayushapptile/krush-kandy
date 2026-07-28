import { Stack } from 'expo-router';
import { Alert, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { PreferenceToggle, SettingsHeader } from '@/features/account';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setDynamicFontSize } from '@/store/slices/app.slice';

const DYNAMIC_FONT_DESCRIPTION = 'Uses your device settings to show bigger,\neasier-to-read text.';

const RELAUNCH_NOTICE =
  'To fully apply accessibility changes, please close the app from your app switcher and open it again.';

export default function AccessibilityScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const dynamicFontSize = useAppSelector((state) => state.app.dynamicFontSize);

  // Shown in both directions, as production does. Text reads the preference without
  // subscribing (see components/ui/text.tsx), so already-mounted screens keep the old scale.
  function toggle(next: boolean) {
    dispatch(setDynamicFontSize(next));
    Alert.alert('Alert', RELAUNCH_NOTICE);
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
        <SettingsHeader title="Accessibility" />

        <View className="px-[16px]">
          <Text className="py-[16px] text-2xl font-sans-bold text-ink">Font Preferences</Text>
          <PreferenceToggle
            label="Dynamic Font Size"
            description={DYNAMIC_FONT_DESCRIPTION}
            value={dynamicFontSize}
            onValueChange={toggle}
          />
        </View>
      </View>
    </>
  );
}
