import { useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useRef } from 'react';
import { findNodeHandle, StyleSheet, View, type ViewStyle } from 'react-native';
import { ZegoTextureView } from 'zego-express-engine-reactnative';

import { useLiveSession } from '@/features/live/session/live-session-provider';

type Props = {
  /** Home's card wants picture without sound; the full-screen player wants both. */
  muted?: boolean;
  style?: ViewStyle;
};

/**
 * A render target for the shared live session. Binds itself while focused.
 *
 * No thumbnail underlay here: covering the texture view with an Image hid working video whenever
 * the "do I own the picture" check was wrong. Placeholders belong to the screen (see
 * `LiveStatusOverlay`), which keys off session status rather than view ownership.
 */
export function LiveVideoSurface({ muted = false, style }: Props) {
  const viewRef = useRef(null);
  const isFocused = useIsFocused();
  const { status, actions } = useLiveSession();

  const claim = useCallback(() => {
    if (!isFocused) return;
    if (status !== 'playing' && status !== 'connecting') return;
    const tag = findNodeHandle(viewRef.current);
    if (tag == null) return;
    // Forced: this runs when the surface takes focus, and the engine may still believe it is
    // rendering into this view when in fact the view was torn down behind another screen.
    actions.bindVideoView(tag, true);
    actions.setMuted(muted);
  }, [isFocused, status, muted, actions]);

  useEffect(claim, [claim]);

  return (
    <View style={style ?? StyleSheet.absoluteFill}>
      <ZegoTextureView ref={viewRef} style={StyleSheet.absoluteFill} onLayout={claim} />
    </View>
  );
}
