import { useEffect, useState } from 'react';

/**
 * Trails `value` by `delayMs`. Search results update as the buyer types, so without this every
 * keystroke would be a Storefront request and the grid would flicker through partial terms.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return settled;
}
