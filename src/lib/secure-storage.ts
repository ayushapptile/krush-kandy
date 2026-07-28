import * as SecureStore from 'expo-secure-store';

export const SecureStorage = {
  get: (key: string) => SecureStore.getItemAsync(key),
  set: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  remove: (key: string) => SecureStore.deleteItemAsync(key),
};

export const AuthTokenKey = 'auth.token';
export const RefreshTokenKey = 'auth.refreshToken';
/** Epoch millis the access token stops being usable, stored as a decimal string. */
export const TokenExpiryKey = 'auth.expiresAt';
