import { router } from 'expo-router';
import { useCallback } from 'react';

import { getAccessToken } from '@/features/account/session';
import { captureError } from '@/lib/log';
import { customerAccountApi } from '@/store/api/customer-account.api';
import { useUpdateCartBuyerIdentityMutation } from '@/store/api/shopify.api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

export function useCheckout() {
  const dispatch = useAppDispatch();
  const cartId = useAppSelector((state) => state.cart.cartId);
  const authStatus = useAppSelector((state) => state.auth.status);
  const [updateBuyerIdentity] = useUpdateCartBuyerIdentityMutation();

  /**
   * Associates the signed-in customer with the cart so the order is attributed to them.
   * Failing to attach must not block checkout — a guest checkout is better than none.
   *
   * The Customer Account API access token is accepted here directly; no exchange for a
   * classic Storefront token is needed. The email is fetched imperatively rather than read
   * from a hook's cache, because whether that cache has resolved depends on how quickly the
   * buyer reached the button — and an unresolved cache silently sent no email at all.
   *
   * Note Shopify leaves `buyerIdentity.email` null whenever `customerAccessToken` is also
   * sent: the customer association supersedes it. Sending it is still correct for the guest
   * case and harmless here.
   */
  const attachBuyerIdentity = useCallback(async () => {
    if (authStatus !== 'signedIn' || !cartId) return;
    try {
      const token = await getAccessToken();
      if (!token) return;

      const customer = await dispatch(customerAccountApi.endpoints.getCustomer.initiate()).unwrap();

      await updateBuyerIdentity({
        cartId,
        buyerIdentity: {
          customerAccessToken: token,
          ...(customer?.email ? { email: customer.email } : {}),
        },
      }).unwrap();
    } catch (error) {
      captureError(error, { scope: 'checkout-buyer-identity' });
    }
  }, [authStatus, cartId, dispatch, updateBuyerIdentity]);

  // Identity is attached before navigating so the checkout page loads already associated;
  // doing it after would mean Shopify had already rendered an anonymous checkout.
  const openCheckout = useCallback(async () => {
    await attachBuyerIdentity();
    router.push('/checkout');
  }, [attachBuyerIdentity]);

  return { openCheckout };
}
