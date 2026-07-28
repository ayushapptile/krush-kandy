import { Ionicons } from '@expo/vector-icons';

export type AccountLink = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  /** Opened in the system browser. Absent on rows that run an action instead. */
  href?: string;
  action?: 'share';
};

/**
 * The profile "Links" list, matching the published Krush Kandy app. Every URL was read
 * from the app config and verified live.
 */
export const ACCOUNT_LINKS: AccountLink[] = [
  { icon: 'link-outline', label: 'Our Website', href: 'https://krushkandy.com' },
  {
    icon: 'link-outline',
    label: 'Join VIP Group',
    href: 'https://www.facebook.com/groups/krushkandyboutique/',
  },
  { icon: 'link-outline', label: 'About Us', href: 'https://krushkandy.com/pages/about-us' },
  {
    icon: 'link-outline',
    label: 'Return Policy',
    href: 'https://krushkandy.com/policies/refund-policy',
  },
  {
    icon: 'link-outline',
    label: 'Start a Return',
    href: 'https://krush-kandy.shipstationreturns.com/',
  },
];
