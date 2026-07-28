import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

type CartAssistState = {
  /**
   * Set when the cart changed underneath the shopper — adopted from another session, or
   * emptied because it was already checked out. Deliberately not persisted: it describes one
   * moment, and showing it again after a relaunch would be nonsense.
   */
  notice: string | null;
};

const initialState: CartAssistState = {
  notice: null,
};

const cartAssistSlice = createSlice({
  name: 'cartAssist',
  initialState,
  reducers: {
    setCartAssistNotice(state, action: PayloadAction<string | null>) {
      state.notice = action.payload;
    },
  },
});

export const { setCartAssistNotice } = cartAssistSlice.actions;
export default cartAssistSlice.reducer;
