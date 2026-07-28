const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  CAD: '$',
  AUD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
};

/** Production shows "$79.90" — symbol, not the currency code. */
export function formatMoney(amount: string, currencyCode: string): string {
  const value = Number(amount);
  const formatted = Number.isFinite(value) ? value.toFixed(2) : amount;
  const symbol = CURRENCY_SYMBOLS[currencyCode];
  return symbol ? `${symbol}${formatted}` : `${currencyCode} ${formatted}`;
}

const MINUTE = 60;
const HOUR = MINUTE * 60;
const DAY = HOUR * 24;

/** Production's live-sale cards read "18 hours ago" / "1 day ago". */
export function formatRelativeTime(iso: string | null, now = Date.now()): string {
  if (!iso) return '';
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return '';

  const seconds = Math.max(0, Math.round((now - then) / 1000));
  if (seconds < MINUTE) return 'just now';

  const [value, unit] =
    seconds < HOUR
      ? [Math.floor(seconds / MINUTE), 'minute']
      : seconds < DAY
        ? [Math.floor(seconds / HOUR), 'hour']
        : [Math.floor(seconds / DAY), 'day'];

  return `${value} ${unit}${value === 1 ? '' : 's'} ago`;
}

/** Viewer pills read "1k" / "1.4k" — one decimal, and no trailing ".0". */
export function formatCompactCount(count: number): string {
  if (count < 1000) return `${count}`;
  const thousands = count / 1000;
  return `${thousands < 10 ? Number(thousands.toFixed(1)) : Math.round(thousands)}k`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Production's waitlist card reads "Added on Jul 27, 2026". */
export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}
