import '../global.css';

import {
  NunitoSans_400Regular,
  NunitoSans_500Medium,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
  useFonts,
} from '@expo-google-fonts/nunito-sans';
import { PTSerif_400Regular, PTSerif_700Bold } from '@expo-google-fonts/pt-serif';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import { ErrorBoundary } from '@/components/error-boundary';
import { PushPrompt, SessionRestore } from '@/features/account';
import { CartAssistNotice, CartAssistSync } from '@/features/cart/cart-assist';
import { LiveSessionProvider } from '@/features/live';
import { persistor, store } from '@/store';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Each weight is a separate family — see the note in global.css.
  const [fontsLoaded, fontError] = useFonts({
    NunitoSans_400Regular,
    NunitoSans_500Medium,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
    PTSerif_400Regular,
    PTSerif_700Bold,
  });

  // Hide the splash once fonts resolve; on error still show the app rather than hang.
  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ErrorBoundary>
      <Provider store={store}>
        <PersistGate loading={null} persistor={persistor}>
          <SessionRestore />
          <SafeAreaProvider>
            <CartAssistSync />
            {/* Above the navigator: the Home card and the live screen share one session. */}
            <LiveSessionProvider>
              <Stack screenOptions={{ headerShown: false }} />
            </LiveSessionProvider>
            {/* After the Stack so the notice overlays whichever screen is showing. */}
            <CartAssistNotice />
            <PushPrompt />
          </SafeAreaProvider>
        </PersistGate>
      </Provider>
    </ErrorBoundary>
  );
}
