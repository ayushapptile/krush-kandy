import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

type FavoritesState = {
  /** Shopify product GIDs. Local-only, persisted to AsyncStorage. */
  ids: string[];
};

const initialState: FavoritesState = {
  ids: [],
};

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState,
  reducers: {
    toggleFavorite(state, action: PayloadAction<string>) {
      const id = action.payload;
      const index = state.ids.indexOf(id);
      if (index >= 0) state.ids.splice(index, 1);
      // Newest first, so the Favorites tab reads most-recent-first.
      else state.ids.unshift(id);
    },
    clearFavorites(state) {
      state.ids = [];
    },
  },
});

export const { toggleFavorite, clearFavorites } = favoritesSlice.actions;
export default favoritesSlice.reducer;
