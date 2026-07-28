import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/**
 * Whether a customer token exists — deliberately *not* the token itself, which lives in the
 * keychain via SecureStore. This slice is excluded from redux-persist for the same reason:
 * AsyncStorage is plain text on disk.
 *
 * `unknown` is the state before the keychain has been read on launch, so the account screen
 * can avoid flashing "signed out" at a customer who is signed in.
 */
export type AuthStatus = 'unknown' | 'signedIn' | 'signedOut';

type AuthState = { status: AuthStatus };

const initialState: AuthState = { status: 'unknown' };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthStatus(state, action: PayloadAction<AuthStatus>) {
      state.status = action.payload;
    },
  },
});

export const { setAuthStatus } = authSlice.actions;
export default authSlice.reducer;
