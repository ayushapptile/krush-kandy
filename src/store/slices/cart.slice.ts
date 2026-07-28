import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/** Matches what Apptile keeps server-side, so the two lists stay comparable. */
const MAX_CHECKED_OUT = 5;

type CartState = {
  /** Shopify cart id. Persisted so the cart survives app restarts. */
  cartId: string | null;
  /**
   * Cart tokens this device has already turned into orders. Apptile records the same thing on
   * the customer, but that write happens as we navigate away and Cart Assist may read the
   * metafield before it lands — in which case it would hand the shopper back a cart they have
   * already paid for. This is the local half of that guard.
   */
  checkedOutTokens: string[];
};

const initialState: CartState = {
  cartId: null,
  checkedOutTokens: [],
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    setCartId(state, action: PayloadAction<string | null>) {
      state.cartId = action.payload;
    },
    clearCart(state) {
      state.cartId = null;
    },
    recordCheckedOutCart(state, action: PayloadAction<string>) {
      // redux-persist's default reconciler swaps in the stored slice whole rather than merging
      // it over the initial state, so a slice persisted before this field existed arrives
      // without it. Any new field here needs the same guard.
      if (!state.checkedOutTokens) state.checkedOutTokens = [];
      if (state.checkedOutTokens.includes(action.payload)) return;
      state.checkedOutTokens.push(action.payload);
      if (state.checkedOutTokens.length > MAX_CHECKED_OUT) state.checkedOutTokens.shift();
    },
  },
});

export const { setCartId, clearCart, recordCheckedOutCart } = cartSlice.actions;
export default cartSlice.reducer;
