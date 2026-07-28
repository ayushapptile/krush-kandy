import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActiveProductCard } from '@/features/live/components/active-product-card';
import { CommentList } from '@/features/live/components/comment-list';
import { HideCommentsToggle } from '@/features/live/components/hide-comments-toggle';
import { LiveBottomBar } from '@/features/live/components/live-bottom-bar';
import { LiveHeader } from '@/features/live/components/live-header';
import { ReactionPicker } from '@/features/live/components/reaction-picker';
import { SoldChips } from '@/features/live/components/sold-chips';
import type { LiveReaction } from '@/features/live/reactions';
import type { LiveSessionCapabilities, LiveSessionState } from '@/features/live/types';

const TOP_SCRIM = ['rgba(0,0,0,0.55)', 'transparent'] as const;
const BOTTOM_SCRIM = ['transparent', 'rgba(0,0,0,0.55)'] as const;

type Props = {
  session: LiveSessionState;
  capabilities: LiveSessionCapabilities;
  cartCount: number;
  sending: boolean;
  onBack: () => void;
  onToggleMute: () => void;
  onOpenCart: () => void;
  onOpenShop: () => void;
  onSendComment: (text: string) => void;
  onReact: (reaction: LiveReaction) => void;
  isFavorite: boolean;
  onOpenProduct: () => void;
  /** Transport controls for a recording; live has nothing to seek. */
  transportControls?: ReactNode;
  onToggleFavorite: () => void;
  onShareProduct: () => void;
};

/** Bar height plus its gap, so the tray sits directly on top of the reaction button. */
const BAR_HEIGHT = 44;
const TRAY_GAP = 8;

/**
 * Everything drawn over the video. Takes state rather than calling the session hook so a replay
 * can render the identical chrome from a recording.
 */
export function LiveOverlay({
  session,
  capabilities,
  cartCount,
  sending,
  onBack,
  onToggleMute,
  onOpenCart,
  onOpenShop,
  onSendComment,
  onReact,
  isFavorite,
  onOpenProduct,
  transportControls,
  onToggleFavorite,
  onShareProduct,
}: Props) {
  const insets = useSafeAreaInsets();
  const [commentsHidden, setCommentsHidden] = useState(false);
  const [reactionsOpen, setReactionsOpen] = useState(false);

  return (
    <View className="absolute inset-0" pointerEvents="box-none">
      <LinearGradient
        colors={TOP_SCRIM}
        className="absolute left-0 right-0 top-0 h-[130px]"
        pointerEvents="none"
      />
      <LinearGradient
        colors={BOTTOM_SCRIM}
        className="absolute bottom-0 left-0 right-0 h-[220px]"
        pointerEvents="none"
      />

      <View style={{ paddingTop: insets.top + 6 }} pointerEvents="box-none">
        <LiveHeader
          elapsedMs={session.elapsedMs}
          viewerCount={session.viewerCount}
          muted={session.muted}
          cartCount={cartCount}
          showLiveBadge={capabilities.showLiveBadge}
          showViewerCount={capabilities.showViewerCount}
          onBack={onBack}
          onToggleMute={onToggleMute}
          onOpenCart={onOpenCart}
        />
      </View>

      {capabilities.canShop && session.activeProduct && (
        <View className="mt-2" pointerEvents="box-none">
          <ActiveProductCard
            product={session.activeProduct}
            isFavorite={isFavorite}
            onOpen={onOpenProduct}
            onToggleFavorite={onToggleFavorite}
            onShare={onShareProduct}
          />
        </View>
      )}

      <View className="flex-1" pointerEvents="none" />

      <SoldChips cards={session.sold} />

      {!commentsHidden && (
        <View className="mt-1.5" pointerEvents="box-none">
          <CommentList comments={session.comments} hostName={session.stream?.hostName ?? null} />
        </View>
      )}

      {/* Nothing to hide when the pane is empty, and a dangling control reads as broken. */}
      {(session.comments.length > 0 || commentsHidden) && (
        <View className="mt-1.5" pointerEvents="box-none">
          <HideCommentsToggle
            hidden={commentsHidden}
            onToggle={() => setCommentsHidden((prev) => !prev)}
          />
        </View>
      )}

      {transportControls && (
        <View className="mt-2" pointerEvents="box-none">
          {transportControls}
        </View>
      )}

      <View
        className="mt-2.5"
        style={{ paddingBottom: insets.bottom + 8 }}
        pointerEvents="box-none"
      >
        <LiveBottomBar
          canComment={capabilities.canComment}
          canReact={capabilities.canReact}
          canShop={capabilities.canShop}
          sending={sending}
          reactionsOpen={reactionsOpen}
          onOpenShop={onOpenShop}
          onSendComment={onSendComment}
          onToggleReactions={() => setReactionsOpen((prev) => !prev)}
        />
      </View>

      {reactionsOpen && (
        <>
          {/* Transparent, not dimmed — an outside tap should close the tray without hiding the
              stream behind a scrim. Rendered before the tray so the tray stays tappable. */}
          <Pressable
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
            onPress={() => setReactionsOpen(false)}
          />
          <View
            style={{
              position: 'absolute',
              right: 12,
              bottom: insets.bottom + 8 + BAR_HEIGHT + TRAY_GAP,
            }}
          >
            <ReactionPicker
              onSelect={(reaction) => {
                onReact(reaction);
                setReactionsOpen(false);
              }}
            />
          </View>
        </>
      )}
    </View>
  );
}
