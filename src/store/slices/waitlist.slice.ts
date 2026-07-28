import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/**
 * Production's waitlist card shows the exact variant waited on and when it was added, so the
 * entry has to carry more than a product id. `variantId` is unused today but is what a
 * preauthorisation would charge against.
 */
export type WaitlistEntry = {
  /**
   * Shopify *variant* GID, and the key for the whole entry. The engine's LocalWaitlist keys
   * by variant for the same reason: you wait on one size/colour, not the product, and
   * pre-order eligibility is decided per variant.
   */
  variantId: string;
  productId: string;
  addedAt: string;
};

type WaitlistState = {
  /**
   * Local-only, persisted to AsyncStorage. This tracks *interest* only: notifying on restock,
   * and preauthorising, both need a backend that does not exist yet.
   */
  entries: WaitlistEntry[];
};

const initialState: WaitlistState = {
  entries: [],
};

const waitlistSlice = createSlice({
  name: 'waitlist',
  initialState,
  reducers: {
    addToWaitlist(state, action: PayloadAction<WaitlistEntry>) {
      const entry = action.payload;
      const existing = state.entries.findIndex((item) => item.variantId === entry.variantId);
      if (existing >= 0) state.entries.splice(existing, 1);
      // Newest first, so the Waitlist tab reads most-recent-first.
      state.entries.unshift(entry);
    },
    removeFromWaitlist(state, action: PayloadAction<string>) {
      state.entries = state.entries.filter((item) => item.variantId !== action.payload);
    },
    clearWaitlist(state) {
      state.entries = [];
    },
  },
});

export const { addToWaitlist, removeFromWaitlist, clearWaitlist } = waitlistSlice.actions;
export default waitlistSlice.reducer;
