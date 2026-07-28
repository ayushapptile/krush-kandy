import { Text as RNText, type TextProps } from 'react-native';

import { store } from '@/store';

/**
 * App-wide Text. Applies the brand family by default; a weight utility placed in
 * `className` (font-sans-medium / -semibold / -bold) overrides it because it comes later.
 *
 * Import this instead of react-native's Text — RN does not inherit fontFamily from a
 * parent View, so there is no global way to set it.
 *
 * `allowFontScaling` follows the Accessibility screen's Dynamic Font Size preference. It is
 * read off the store singleton rather than through `useAppSelector` because ErrorBoundary
 * renders Text outside the Redux Provider, where a hook would throw and turn a handled error
 * into a crash. Reading without subscribing is also why the toggle asks for a relaunch.
 */
export function Text({ className = '', ...rest }: TextProps & { className?: string }) {
  return (
    <RNText
      allowFontScaling={store.getState().app.dynamicFontSize}
      className={`font-sans ${className}`}
      {...rest}
    />
  );
}
