import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

type ThemePreference = 'system' | 'light' | 'dark';

type AppState = {
  hasOnboarded: boolean;
  themePreference: ThemePreference;
  notificationsEnabled: boolean;
  dynamicFontSize: boolean;
  /** Whether the launch-time "Don't Miss Out" prompt has been shown. Never reset. */
  pushPromptSeen: boolean;
};

const initialState: AppState = {
  hasOnboarded: false,
  themePreference: 'system',
  // Production ships both of these defaults: notifications on, font scaling off.
  notificationsEnabled: true,
  dynamicFontSize: false,
  pushPromptSeen: false,
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setHasOnboarded(state, action: PayloadAction<boolean>) {
      state.hasOnboarded = action.payload;
    },
    setThemePreference(state, action: PayloadAction<ThemePreference>) {
      state.themePreference = action.payload;
    },
    setNotificationsEnabled(state, action: PayloadAction<boolean>) {
      state.notificationsEnabled = action.payload;
    },
    setDynamicFontSize(state, action: PayloadAction<boolean>) {
      state.dynamicFontSize = action.payload;
    },
    markPushPromptSeen(state) {
      state.pushPromptSeen = true;
    },
  },
});

export const {
  setHasOnboarded,
  setThemePreference,
  setNotificationsEnabled,
  setDynamicFontSize,
  markPushPromptSeen,
} = appSlice.actions;
export default appSlice.reducer;
