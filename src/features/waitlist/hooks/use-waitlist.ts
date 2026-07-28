import { useCallback } from 'react';

import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  addToWaitlist,
  removeFromWaitlist,
  type WaitlistEntry,
} from '@/store/slices/waitlist.slice';

/** Waitlisted products are local-only (persisted to AsyncStorage), keyed by Shopify product GID. */
export function useWaitlist() {
  const dispatch = useAppDispatch();
  // Defaulted: an older persisted shape stored plain ids, and rehydration replaces the slice
  // wholesale rather than merging, so `entries` can be absent on first launch after upgrade.
  const entries = useAppSelector((state) => state.waitlist.entries ?? []);

  const add = useCallback(
    (entry: Omit<WaitlistEntry, 'addedAt'>) => {
      dispatch(addToWaitlist({ ...entry, addedAt: new Date().toISOString() }));
    },
    [dispatch]
  );

  const remove = useCallback(
    (variantId: string) => {
      dispatch(removeFromWaitlist(variantId));
    },
    [dispatch]
  );

  const isWaitlisted = useCallback(
    (variantId: string) => entries.some((entry) => entry.variantId === variantId),
    [entries]
  );

  const toggle = useCallback(
    (entry: Omit<WaitlistEntry, 'addedAt'>) => {
      if (isWaitlisted(entry.variantId)) remove(entry.variantId);
      else add(entry);
    },
    [add, isWaitlisted, remove]
  );

  return { entries, add, remove, toggle, isWaitlisted };
}
