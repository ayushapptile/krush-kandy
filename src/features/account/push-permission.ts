import * as Notifications from 'expo-notifications';

/**
 * OS-level notification permission, kept separate from the app's own on/off preference.
 *
 * The two are not the same thing and production conflates them — its toggle reads "Enabled"
 * on a device where POST_NOTIFICATIONS is denied, so the screen claims notifications are on
 * while the OS drops every one. Here the preference can only be on when permission is granted.
 */
export type PushPermission = 'granted' | 'denied' | 'undetermined';

export async function getPushPermission(): Promise<PushPermission> {
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return 'granted';
  // `undetermined` is the only state worth prompting in; a denial the OS will no longer
  // surface a dialog for has to be sent to Settings instead.
  if (status === 'undetermined' && canAskAgain) return 'undetermined';
  return 'denied';
}

/** Shows the OS dialog. Only meaningful when the current state is `undetermined`. */
export async function requestPushPermission(): Promise<PushPermission> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted' ? 'granted' : 'denied';
}
