/**
 * No `sso=silent` helper here on purpose. Shopify documents that parameter for carrying a new
 * customer accounts session into checkout, and it does not work from this app: a captured
 * checkout showed three attempts, each ending
 * `/customer_authentication/callback?...&error=login_required`, costing a redirect round trip
 * apiece and achieving nothing. The signed-in buyer appears in checkout because the cart
 * carries `buyerIdentity.customer` instead. Don't reintroduce it without re-checking the log.
 */

/**
 * Shopify redirects to a thank-you page once payment succeeds. That redirect is the only
 * signal a WebView gets that an order was placed — without watching for it the cart is never
 * cleared, which is the bug this checkout had before.
 *
 * Deliberately thank-you only. An earlier version also matched `/orders`, which would clear
 * the cart the moment a buyer opened order history — reachable from the account menu that
 * appears inside checkout now that the customer is signed in. Both the legacy (`thank_you`)
 * and current (`thank-you`) spellings occur, depending on checkout version.
 */
const ORDER_PLACED = /\/thank[-_]you\b/i;

export function isOrderPlacedUrl(url: string | null | undefined): boolean {
  return !!url && ORDER_PLACED.test(url);
}
