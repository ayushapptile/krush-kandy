import { Dimensions } from 'react-native';

/**
 * Measured off the production Android home screen (1240px wide at 560dpi): cards are 582px
 * wide, gutters 57px, gap 43px — so 166dp cards on a 354dp-wide screen, a 0.47 fraction.
 *
 * Deliberately narrower than that here. Matching prod's *fraction* on a wider phone makes
 * the card absolutely much larger (207dp on a 440pt screen), which read as oversized; 0.42
 * brings it back toward prod's real 166dp while still peeking the next card enough to signal
 * the row scrolls.
 */
const CARD_WIDTH_FRACTION = 0.42;

export const REPLAY_ROW_GUTTER = 16;
export const REPLAY_CARD_GAP = 12;
export const REPLAY_CARD_WIDTH = Math.round(Dimensions.get('window').width * CARD_WIDTH_FRACTION);
