import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { getPushPermission, type PushPermission } from '@/features/account/push-permission';
import { captureError } from '@/lib/log';
import { useAppSelector } from '@/store/hooks';

type Result = {
  /** Null until the first check resolves, so callers can avoid flashing the wrong label. */
  permission: PushPermission | null;
  /** The preference and the OS grant together — what the buyer actually gets. */
  isEnabled: boolean;
  refresh: () => void;
};

/**
 * Notification state as the buyer experiences it. Re-checked whenever the app comes back to
 * the foreground because permission is revocable from system Settings at any time, which
 * would otherwise leave the account screen advertising notifications that no longer arrive.
 */
export function usePushPermission(): Result {
  const preferenceOn = useAppSelector((state) => state.app.notificationsEnabled);
  const [permission, setPermission] = useState<PushPermission | null>(null);

  const refresh = useCallback(() => {
    getPushPermission()
      .then(setPermission)
      .catch((error) => {
        captureError(error, { scope: 'push-permission-check' });
        setPermission('denied');
      });
  }, []);

  useEffect(refresh, [refresh]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  return { permission, isEnabled: permission === 'granted' && preferenceOn, refresh };
}
