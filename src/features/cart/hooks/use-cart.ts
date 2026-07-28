import { useCallback } from 'react';

import { EMPTY_CART, type Cart } from '@/store/api/mappers/cart.mapper';
import {
  useAddCartLinesMutation,
  useCreateCartMutation,
  useGetCartQuery,
  useRemoveCartLinesMutation,
  useUpdateCartLinesMutation,
} from '@/store/api/shopify.api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setCartId } from '@/store/slices/cart.slice';

export function useCart() {
  const dispatch = useAppDispatch();
  const cartId = useAppSelector((state) => state.cart.cartId);

  // `currentData`, not `data`: `data` is the last result for *any* argument, so it survives
  // both a switch to a different cart and the query being skipped — which meant a cleared or
  // swapped cart went on rendering its old lines.
  const {
    currentData,
    isLoading: isFirstLoad,
    isFetching,
  } = useGetCartQuery(cartId ?? '', { skip: !cartId });

  const cart = currentData ?? EMPTY_CART;
  // Only a spinner when there is genuinely nothing to show; a refetch behind an existing cart
  // should not blank it out.
  const isLoading = !currentData && (isFirstLoad || isFetching);

  const [createCart, createState] = useCreateCartMutation();
  const [addLines, addState] = useAddCartLinesMutation();
  const [updateLines, updateState] = useUpdateCartLinesMutation();
  const [removeLines, removeState] = useRemoveCartLinesMutation();

  /**
   * Shopify has no "add to cart" without a cart, so the first add creates one and we persist
   * its id. A cart that has since expired server-side comes back null, which `toCart` maps to
   * EMPTY_CART — so fall back to creating a fresh one.
   *
   * The expiry check is on the mutation's own result rather than on the loaded cart: whether
   * that cart has finished loading depends on how fast the shopper tapped, and Cart Assist can
   * swap the id out from under it.
   */
  const addItem = useCallback(
    async (variantId: string, quantity = 1, sellingPlanId?: string): Promise<Cart> => {
      // The plan is part of the line's identity, not a modifier: the same variant can sit in
      // the cart twice, once bought outright and once pre-ordered, and Shopify keeps them
      // as separate lines.
      const lines = [
        { merchandiseId: variantId, quantity, ...(sellingPlanId ? { sellingPlanId } : {}) },
      ];

      if (cartId) {
        const updated = await addLines({ cartId, lines }).unwrap();
        if (updated.id) return updated;
      }

      const created = await createCart(lines).unwrap();
      dispatch(setCartId(created.id));
      return created;
    },
    [addLines, cartId, createCart, dispatch]
  );

  const setQuantity = useCallback(
    async (lineId: string, quantity: number) => {
      if (!cartId) return;
      if (quantity <= 0) {
        await removeLines({ cartId, lineIds: [lineId] }).unwrap();
        return;
      }
      await updateLines({ cartId, lines: [{ id: lineId, quantity }] }).unwrap();
    },
    [cartId, removeLines, updateLines]
  );

  const removeItem = useCallback(
    async (lineId: string) => {
      if (!cartId) return;
      await removeLines({ cartId, lineIds: [lineId] }).unwrap();
    },
    [cartId, removeLines]
  );

  return {
    cart,
    isLoading,
    isMutating:
      createState.isLoading || addState.isLoading || updateState.isLoading || removeState.isLoading,
    addItem,
    setQuantity,
    removeItem,
  };
}
