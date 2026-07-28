import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';

import {
  markCartCheckedOut,
  toCartToken,
  toNumericCustomerId,
} from '@/features/cart/cart-assist/client';
import { syncCartAssist } from '@/features/cart/cart-assist/sync';
import { Env } from '@/lib/env';
import { useGetCustomerQuery } from '@/store/api/customer-account.api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { recordCheckedOutCart } from '@/store/slices/cart.slice';

/**
 * The app-wide triggers: signing in, the cart id changing, and the app returning to the
 * foreground. Screens add their own focus trigger through `useCartAssistOnFocus`.
 */
export function useCartAssist() {
  const dispatch = useAppDispatch();
  const cartId = useAppSelector((state) => state.cart.cartId);
  const authStatus = useAppSelector((state) => state.auth.status);

  useEffect(() => {
    if (authStatus !== 'signedIn') return;
    void dispatch(syncCartAssist());
  }, [authStatus, cartId, dispatch]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void dispatch(syncCartAssist());
    });
    return () => subscription.remove();
  }, [dispatch]);
}

/**
 * Syncs whenever the screen comes into view. Worth doing on the screens where a stale cart is
 * most visible — home, whose badge is the shopper's only cart count, and the cart itself.
 *
 * Overlapping triggers are harmless: the sync coalesces concurrent callers into one run.
 */
export function useCartAssistOnFocus() {
  const dispatch = useAppDispatch();

  useFocusEffect(
    useCallback(() => {
      void dispatch(syncCartAssist());
    }, [dispatch])
  );
}

/**
 * Records that the customer's shared cart became an order, so neither this device nor the web
 * store picks it back up. Called from checkout, the only place that knows an order was placed.
 */
export function useCartAssistCheckedOut() {
  const dispatch = useAppDispatch();
  const authStatus = useAppSelector((state) => state.auth.status);
  const { data: customer } = useGetCustomerQuery(undefined, { skip: authStatus !== 'signedIn' });
  const customerId = toNumericCustomerId(customer?.id);

  return useCallback(
    async (cartId: string | null) => {
      const token = toCartToken(cartId);
      // Recorded locally first, and unconditionally: this device must not re-adopt the cart
      // even if the customer is unknown or the call below never lands.
      if (token) dispatch(recordCheckedOutCart(token));
      if (!Env.cartAssist.enabled) return;
      await markCartCheckedOut(customerId);
    },
    [customerId, dispatch]
  );
}
