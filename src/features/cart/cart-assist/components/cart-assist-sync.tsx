import { useCartAssist } from '@/features/cart/cart-assist/use-cart-assist';

/**
 * Runs the cart reconciliation for the whole app. Renders nothing.
 *
 * Mounted at the root, like `SessionRestore`, because the sync has to happen whichever screen
 * the shopper opened the app on — an agent's cart is most useful before they reach the cart.
 */
export function CartAssistSync() {
  useCartAssist();
  return null;
}
