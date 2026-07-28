import { useCallback } from 'react';

import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { toggleFavorite } from '@/store/slices/favorites.slice';

/** Favourites are local-only (persisted to AsyncStorage), keyed by Shopify product GID. */
export function useFavorites() {
  const dispatch = useAppDispatch();
  const favoriteIds = useAppSelector((state) => state.favorites.ids);

  const toggle = useCallback(
    (productId: string) => {
      dispatch(toggleFavorite(productId));
    },
    [dispatch]
  );

  const isFavorite = useCallback(
    (productId: string) => favoriteIds.includes(productId),
    [favoriteIds]
  );

  return { favoriteIds, toggle, isFavorite };
}
