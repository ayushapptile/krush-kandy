import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import {
  FLUSH,
  PAUSE,
  PERSIST,
  type PersistConfig,
  PURGE,
  persistReducer,
  persistStore,
  REGISTER,
  REHYDRATE,
} from 'redux-persist';
import autoMergeLevel2 from 'redux-persist/lib/stateReconciler/autoMergeLevel2';

import { productGroupsApi } from '@/features/product-groups/api/product-groups.api';
import { baseApi } from '@/store/api/base.api';
import { customerAccountApi } from '@/store/api/customer-account.api';
import { liveSellingApi } from '@/store/api/live-selling.api';
import { shopifyApi } from '@/store/api/shopify.api';
import appReducer from '@/store/slices/app.slice';
import authReducer from '@/store/slices/auth.slice';
import cartAssistReducer from '@/store/slices/cart-assist.slice';
import cartReducer from '@/store/slices/cart.slice';
import favoritesReducer from '@/store/slices/favorites.slice';
import waitlistReducer from '@/store/slices/waitlist.slice';

const rootReducer = combineReducers({
  app: appReducer,
  auth: authReducer,
  cart: cartReducer,
  cartAssist: cartAssistReducer,
  favorites: favoritesReducer,
  waitlist: waitlistReducer,
  [baseApi.reducerPath]: baseApi.reducer,
  [shopifyApi.reducerPath]: shopifyApi.reducer,
  [productGroupsApi.reducerPath]: productGroupsApi.reducer,
  [liveSellingApi.reducerPath]: liveSellingApi.reducer,
  [customerAccountApi.reducerPath]: customerAccountApi.reducer,
});

// Annotated rather than inferred: `autoMergeLevel2` is generic, and letting TS resolve its
// type parameter from the object literal collapses the store's state back to `PersistPartial`.
const persistConfig: PersistConfig<ReturnType<typeof rootReducer>> = {
  key: 'root',
  version: 1,
  storage: AsyncStorage,
  whitelist: ['app', 'cart', 'favorites', 'waitlist'],
  /**
   * Level 2 rather than the default level 1: level 1 swaps each whitelisted slice out
   * wholesale, so a field added to a slice later reads as `undefined` on any install that
   * persisted the older shape instead of falling back to its initial value. Every persisted
   * slice is a flat object, so merging one level deeper is safe.
   */
  stateReconciler: autoMergeLevel2,
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(
      baseApi.middleware,
      shopifyApi.middleware,
      productGroupsApi.middleware,
      liveSellingApi.middleware,
      customerAccountApi.middleware
    ),
});

export const persistor = persistStore(store);

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;
