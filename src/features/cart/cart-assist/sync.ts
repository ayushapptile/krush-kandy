import { getAccessToken } from '@/features/account/session';
import {
  mergeCarts,
  reportCart,
  toCartGid,
  toCartToken,
  toNumericCustomerId,
} from '@/features/cart/cart-assist/client';
import { Env } from '@/lib/env';
import { captureError } from '@/lib/log';
import type { AppDispatch, RootState } from '@/store';
import { customerAccountApi } from '@/store/api/customer-account.api';
import { EMPTY_CART_ASSIST_STATE } from '@/store/api/mappers/cart-assist.mapper';
import { shopifyApi } from '@/store/api/shopify.api';
import { setCartAssistNotice } from '@/store/slices/cart-assist.slice';
import { clearCart, setCartId } from '@/store/slices/cart.slice';

const ADOPTED_NOTICE = 'We found your saved cart and synced it.';
const SPENT_NOTICE = 'That cart was already checked out. Started a fresh one.';

/**
 * Screen focus, app foreground and cart changes all ask for a sync, and they overlap
 * constantly — opening the cart tab is a focus *and* a foreground. Callers share the one
 * in-flight run rather than queueing duplicates behind each other.
 */
let inFlight: Promise<void> | null = null;

/** Suppresses the repeat report when adopting a cart re-triggers the callers above. */
let lastReported: string | null = null;

/** Merging needs the cart's access key; a token without one cannot be mutated by the service. */
function isMergeable(token: string | null): token is string {
  return !!token && token.includes('key=');
}

async function report(cartId: string, customerId: string, accessToken: string | null) {
  const key = `${customerId}:${cartId}`;
  if (lastReported === key) return;
  lastReported = key;
  await reportCart({ cartId, customerId, accessToken });
}

/**
 * Reconciles this device's cart with the one Apptile holds for the customer, in both
 * directions:
 *
 * - up: the shopper's cart is reported, so a support agent — or the same shopper on the web
 *   store, which reads the identical metafield — can see and edit it.
 * - down: when Apptile has a different cart on file, this device adopts it, after folding in
 *   whatever was added here so nothing is lost.
 *
 * Only for signed-in shoppers: the shared cart hangs off the customer, and the report endpoint
 * rejects a cart with no owner.
 *
 * Every step degrades to "keep the local cart". This is a convenience layer, and a shopper
 * losing their cart to a failed sync would be far worse than a sync that quietly did nothing.
 */
export function syncCartAssist() {
  return async (dispatch: AppDispatch, getState: () => RootState): Promise<void> => {
    if (!Env.cartAssist.enabled) return;
    if (inFlight) return inFlight;

    const run = async () => {
      try {
        if (getState().auth.status !== 'signedIn') return;

        const customer = await dispatch(
          customerAccountApi.endpoints.getCustomer.initiate(undefined, { subscribe: false })
        ).unwrap();
        const customerId = toNumericCustomerId(customer?.id);
        if (!customerId) return;

        // Read the cart id here rather than earlier: awaiting the customer above gives the
        // rest of the app time to change it.
        let localToken = toCartToken(getState().cart.cartId);
        const accessToken = await getAccessToken();

        const state = await dispatch(
          customerAccountApi.endpoints.getCartAssistState.initiate(undefined, {
            subscribe: false,
            forceRefetch: true,
          })
        )
          .unwrap()
          .catch(() => EMPTY_CART_ASSIST_STATE);

        // Orders placed on this device count even before Apptile has recorded them.
        const spent = new Set([
          ...state.checkedOutTokens,
          ...(getState().cart.checkedOutTokens ?? []),
        ]);

        // Checked out on another device or on the web: the cart still in hand is spent, and
        // leaving it would let the shopper "check out" an order they have already placed.
        if (localToken && spent.has(localToken)) {
          dispatch(clearCart());
          dispatch(setCartAssistNotice(SPENT_NOTICE));
          localToken = null;
        }

        // The pointer is not cleared on checkout, only recorded as spent, so it can still name
        // a converted cart.
        const remoteToken = spent.has(state.activeCartToken ?? '') ? null : state.activeCartToken;

        if (!remoteToken || remoteToken === localToken) {
          if (localToken) {
            // No new cart to adopt, but the one we already hold may have been edited in place —
            // an agent adding a line to the shared cart never changes its id. Nothing else
            // refetches it, so invalidate here; `currentData` keeps the old lines on screen
            // meanwhile, so this updates without a flicker.
            dispatch(shopifyApi.util.invalidateTags(['Cart']));
            // Reporting is what makes the backend write the pointer, so a cart created on this
            // device becomes the shared one.
            await report(localToken, customerId, accessToken);
          }
          return;
        }

        // Apptile has a different cart. Fold this device's cart into it first — best-effort,
        // we switch either way, because showing the shared cart is the point of the feature.
        if (isMergeable(localToken)) await mergeCarts(localToken, remoteToken);

        const remoteGid = toCartGid(remoteToken)!;
        const remoteCart = await dispatch(
          shopifyApi.endpoints.getCart.initiate(remoteGid, { subscribe: false, forceRefetch: true })
        )
          .unwrap()
          .catch(() => null);

        // Shopify expires carts; `toCart` maps a missing one to an empty cart with a blank id.
        if (!remoteCart?.id) {
          dispatch(clearCart());
          return;
        }

        dispatch(setCartId(remoteGid));
        dispatch(setCartAssistNotice(ADOPTED_NOTICE));
        await report(remoteToken, customerId, accessToken);
      } catch (error) {
        captureError(error, { scope: 'cart-assist-sync' });
      }
    };

    // The reset has to hang off the promise rather than sit in a `finally` inside `run`: a run
    // that returns before its first `await` would otherwise clear the flag before the line
    // below had even assigned it, leaving `inFlight` set forever and every later sync a no-op.
    inFlight = run().finally(() => {
      inFlight = null;
    });

    return inFlight;
  };
}
