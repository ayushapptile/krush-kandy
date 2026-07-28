import { useEffect, useRef } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { LiveComment } from '@/features/live';

const BUBBLE_BG = 'rgba(0,0,0,0.45)';

/** Share of the screen the pane may occupy. A percentage class collapses here — the parent is
 * auto-height, so the bound has to be a real number. */
const MAX_HEIGHT_RATIO = 0.34;

/**
 * Host and moderator comments align right, matching the engine's `hostCommentItem-alignSelf`.
 * Everyone else — including the viewer's own — stays left.
 */
function isHostSide(comment: LiveComment) {
  return comment.source === 'HOST' || comment.source === 'MODERATOR';
}

type Props = {
  comments: LiveComment[];
  hostName: string | null;
};

export function CommentList({ comments, hostName }: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const { height } = useWindowDimensions();

  useEffect(() => {
    if (!comments.length) return;
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(timer);
  }, [comments.length]);

  if (!comments.length) return null;

  return (
    <ScrollView
      ref={scrollRef}
      style={{ maxHeight: Math.round(height * MAX_HEIGHT_RATIO) }}
      contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 4, gap: 6 }}
      showsVerticalScrollIndicator={false}
    >
      {comments.map((comment) => (
        <View
          key={comment.id}
          style={{
            backgroundColor: BUBBLE_BG,
            alignSelf: isHostSide(comment) ? 'flex-end' : 'flex-start',
            maxWidth: '60%',
            borderRadius: 10,
            paddingHorizontal: 10,
            paddingVertical: 6,
          }}
        >
          <Text className="font-sans-bold text-[14px] leading-[19px] text-white">
            {/* The dashboard stores the host's own comments as "You"; a viewer needs the brand. */}
            {comment.userName === 'You' ? (hostName ?? comment.userName) : comment.userName}
          </Text>
          <Text className="font-sans text-[14px] leading-[19px] text-white">
            {comment.tipAmount ? `${comment.text} · ${comment.tipAmount}` : comment.text}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}
