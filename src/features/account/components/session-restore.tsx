import { useEffect } from 'react';

import { hasSession } from '@/features/account/session';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setAuthStatus } from '@/store/slices/auth.slice';

/**
 * Reads the keychain once at launch and resolves `auth.status` app-wide. Renders nothing.
 *
 * This has to happen at the root rather than inside `useAccount`: the auth status gates
 * things the account screen never touches — checkout attaches the customer to the cart —
 * and if the read only ran when that screen mounted, everything else would see `unknown`
 * and silently treat a signed-in customer as a guest.
 */
export function SessionRestore() {
  const dispatch = useAppDispatch();
  const status = useAppSelector((state) => state.auth.status);

  useEffect(() => {
    if (status !== 'unknown') return;
    let active = true;
    // A stored-but-expired token refreshes inside hasSession(), so a returning customer is
    // signed in before any screen renders.
    hasSession().then((exists) => {
      if (active) dispatch(setAuthStatus(exists ? 'signedIn' : 'signedOut'));
    });
    return () => {
      active = false;
    };
  }, [dispatch, status]);

  return null;
}
