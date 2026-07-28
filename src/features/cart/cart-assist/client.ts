import { Env } from '@/lib/env';
import { captureError } from '@/lib/log';

const REQUEST_TIMEOUT_MS = 8_000;

/**
 * Shopify's cart id is `gid://shopify/Cart/<token>?key=<key>`. Everything on the Apptile side
 * — the customer metafield, the shop-manager row, the dashboard — stores the part after
 * `Cart/`, the `?key=` included: without that key the cart cannot be read back.
 */
export function toCartToken(cartId: string | null | undefined): string | null {
  if (!cartId) return null;
  return cartId.match(/Cart\/(.+)/)?.[1] ?? cartId;
}

export function toCartGid(token: string | null | undefined): string | null {
  if (!token) return null;
  return token.startsWith('gid://') ? token : `gid://shopify/Cart/${token}`;
}

/** The backend keys the customer by number, not by GID. */
export function toNumericCustomerId(customerGid: string | null | undefined): string | null {
  if (!customerGid) return null;
  return customerGid.match(/Customer\/(\d+)/)?.[1] ?? null;
}

async function request(url: string, init: RequestInit): Promise<Response | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function headers(accessToken?: string | null): Record<string, string> {
  const result: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-shopify-app-id': Env.apptileAppId,
  };
  // The backend tries to resolve the customer from this token first, but that lookup uses the
  // classic Storefront `customer(customerAccessToken:)` query, which this store does not have —
  // it is on new customer accounts. The lookup fails there and the backend falls back to the
  // `customerId` we send in the body. The header is still sent so the request is shaped the way
  // the backend expects.
  if (accessToken) result['x-shopify-customer-access-token'] = accessToken;
  return result;
}

type ReportArgs = {
  cartId: string;
  /** Numeric, not a GID. Null for a guest — the backend records the cart without an owner. */
  customerId: string | null;
  accessToken?: string | null;
};

/**
 * Tells Apptile which cart this shopper is on. The backend writes the `smart_cart_id` customer
 * metafield itself, with Admin credentials — the app deliberately does not write it, which is
 * why no metafield write scope is needed here.
 *
 * Guest carts are skipped, not sent: the endpoint rejects a report with no customer outright
 * ("Invalid Request"), so sending one only produces noise. Nothing is lost — the cart is
 * reported the moment the shopper signs in, which is also the first moment it can be shared.
 *
 * Fire-and-forget: a shopper's add-to-cart must never fail because a side-channel is down.
 */
export async function reportCart({ cartId, customerId, accessToken }: ReportArgs): Promise<void> {
  const token = toCartToken(cartId);
  if (!token || !customerId) return;
  try {
    const response = await request(`${Env.cartAssist.apiUrl}/update`, {
      method: 'POST',
      headers: headers(accessToken),
      body: JSON.stringify({ cartId: token, customerId, customerAccessToken: accessToken }),
    });
    if (response && !response.ok) {
      captureError(new Error(`cart-assist report failed: ${response.status}`), {
        scope: 'cart-assist',
      });
    }
  } catch (error) {
    captureError(error, { scope: 'cart-assist-report' });
  }
}

/**
 * Marks the customer's active cart as converted, after an order is placed. The backend appends
 * it to `smart_cart_checkedout_ids` (it keeps the last five) rather than deleting anything, so
 * another device still holding that cart id can tell the cart is spent instead of resurrecting
 * a cart the shopper has already paid for.
 *
 * `shop` is required even though the app id would identify the store: this endpoint's auth
 * middleware only lets a request past when it has already resolved a customer, which it does
 * from the request body — and this is a GET. Passing `shop` sends it down the same branch the
 * web store uses, which resolves credentials by domain.
 */
export async function markCartCheckedOut(customerId: string | null): Promise<void> {
  if (!customerId) return;
  const query = `cid=${encodeURIComponent(customerId)}&shop=${encodeURIComponent(Env.shopify.storeDomain)}`;
  try {
    await request(`${Env.cartAssist.apiUrl}/clear?${query}`, {
      method: 'GET',
      headers: headers(),
    });
  } catch (error) {
    captureError(error, { scope: 'cart-assist-clear' });
  }
}

/**
 * Folds the cart built on this device into the one Apptile has on file, before we switch over
 * to the latter. Without this, a shopper who added items as a guest and then signed in would
 * watch those items vanish.
 *
 * Best-effort by design: the caller swaps carts either way, because showing the shared cart is
 * the whole point of the feature and a failed merge is better than no sync at all.
 */
export async function mergeCarts(localCartId: string, remoteCartId: string): Promise<boolean> {
  try {
    const response = await request(Env.cartAssist.mergeApiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cartId1: toCartGid(localCartId),
        cartId2: toCartGid(remoteCartId),
        shop: Env.shopify.storeDomain,
      }),
    });
    return Boolean(response?.ok);
  } catch (error) {
    captureError(error, { scope: 'cart-assist-merge' });
    return false;
  }
}
