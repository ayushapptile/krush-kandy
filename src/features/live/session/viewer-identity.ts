import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const VIEWER_ID_KEY = 'live.viewerId';

let cached: string | null = null;

/**
 * A stable per-install viewer id, reused across streams and app launches.
 *
 * The engine generated a fresh 5-char random string on every render, which is why nothing
 * server-side could be keyed to a viewer: poll votes, giveaway entries and moderator mutes all
 * had to fall back to a device id or the Shopify customer id fetched separately. One durable id
 * fixes all three. It is not the customer id — a viewer may be signed out.
 */
export async function getViewerId(): Promise<string> {
  if (cached) return cached;

  const stored = await AsyncStorage.getItem(VIEWER_ID_KEY);
  if (stored) {
    cached = stored;
    return stored;
  }

  const created = Crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  await AsyncStorage.setItem(VIEWER_ID_KEY, created);
  cached = created;
  return created;
}
