/**
 * Design tokens live in `src/global.css` under `@theme` so Tailwind generates the
 * utilities (`bg-brand`, `text-ink`, …). These constants exist only for the places
 * that need a raw value rather than a class — icon `color` props, ActivityIndicator.
 */
export const Colors = {
  brand: '#c9a19d',
  brandSoft: '#f5edec',
  ink: '#282828',
  muted: '#6b6b6b',
  icon: '#505050',
  line: '#d8dde1',
  control: '#ced4da',
  surface: '#f7f7f7',
  white: '#ffffff',
  scrim: 'rgba(0,0,0,0.45)',
  onDarkMuted: 'rgba(255,255,255,0.6)',
  dotInactive: '#b0b6bd',
  danger: '#cd414b',
  backdrop: 'rgba(0,0,0,0.33)',
  logout: '#c1121f',
  hairline: '#ebeef0',
  videoIcon: '#555e66',
  replay: '#cd414b',
  emptyIcon: '#555e66',
} as const;
