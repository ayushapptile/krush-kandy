import { useCallback } from 'react';

import * as session from '@/features/account/session';
import { captureError } from '@/lib/log';
import { customerAccountApi, useGetCustomerQuery } from '@/store/api/customer-account.api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setAuthStatus } from '@/store/slices/auth.slice';

export type Account = {
  isLoggedIn: boolean;
  /** True until the keychain has been read, so callers can hold off rendering either state. */
  isResolving: boolean;
  name: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  acceptsMarketing: boolean;
  storeCredit: string | null;
  /**
   * Refetches the customer. Store credit changes outside the app — spent at checkout, issued
   * by staff — so any screen showing it should call this on focus rather than trust the cache.
   */
  refresh: () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

/**
 * Shopify new customer accounts. The token lives in the keychain (see `session.ts`); Redux
 * holds only whether one exists, and the customer's details come from the Customer Account
 * API rather than being cached alongside the token.
 */
export function useAccount(): Account {
  const dispatch = useAppDispatch();
  const status = useAppSelector((state) => state.auth.status);

  const isLoggedIn = status === 'signedIn';
  const { data: customer, refetch } = useGetCustomerQuery(undefined, { skip: !isLoggedIn });

  // Guarded: refetch() on a skipped query is a no-op, and calling it while signed out would
  // fire a request with no token.
  const refresh = useCallback(() => {
    if (isLoggedIn) refetch();
  }, [isLoggedIn, refetch]);

  // Caught rather than left to reject: an unhandled rejection here looks identical to the
  // button doing nothing, which is exactly how a misconfigured redirect scheme presents.
  const handleSignIn = useCallback(async () => {
    try {
      const ok = await session.signIn();
      if (!ok) return;
      dispatch(setAuthStatus('signedIn'));
      // The previous customer's data must not survive into the new session.
      dispatch(customerAccountApi.util.invalidateTags(['Customer']));
    } catch (error) {
      captureError(error, { scope: 'customer-account-sign-in' });
    }
  }, [dispatch]);

  const handleSignOut = useCallback(async () => {
    await session.signOut();
    dispatch(setAuthStatus('signedOut'));
    dispatch(customerAccountApi.util.resetApiState());
  }, [dispatch]);

  return {
    isLoggedIn,
    isResolving: status === 'unknown',
    name: customer?.name ?? null,
    firstName: customer?.firstName ?? '',
    lastName: customer?.lastName ?? '',
    email: customer?.email ?? null,
    acceptsMarketing: customer?.acceptsMarketing ?? false,
    storeCredit: customer?.storeCredit ?? null,
    refresh,
    signIn: handleSignIn,
    signOut: handleSignOut,
  };
}
