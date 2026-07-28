/**
 * The reaction set. `emoji` is what this app draws; `reactionUrl` is what goes on the wire,
 * because the host dashboard and the web viewer render an image, not a glyph.
 *
 * TODO: these assets live under another Apptile app's CDN namespace (`c6a46a39-…`) — they are
 * public and render fine, but they should be re-uploaded under fpstaging's own app id before
 * release so the asset lifecycle belongs to this app.
 */
const CDN = 'https://cdn.apptile.io/c6a46a39-83b1-4306-871a-fd2050d9c641';

export type LiveReaction = {
  id: string;
  emoji: string;
  label: string;
  reactionUrl: string;
};

export const LIVE_REACTIONS: LiveReaction[] = [
  {
    id: 'heart',
    emoji: '❤️',
    label: 'Love it',
    reactionUrl: `${CDN}/64d4af30-bbd0-4f5a-b7e7-ef1f4505eca6/original-480x480.png`,
  },
  {
    id: 'fire',
    emoji: '🔥',
    label: 'Fire',
    reactionUrl: `${CDN}/c85b09fe-6923-4a6e-8b9a-54a64a8ec564/original-480x480.png`,
  },
  {
    id: 'heartEyes',
    emoji: '😍',
    label: 'Heart eyes',
    reactionUrl: `${CDN}/73392450-b147-481e-a67d-66c92904b233/original-480x480.png`,
  },
  {
    id: 'mindBlown',
    emoji: '🤯',
    label: 'Mind blown',
    reactionUrl: `${CDN}/c3dd1799-84cf-44e6-80b4-3792579b6f1d/original.png`,
  },
];
