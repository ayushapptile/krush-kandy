import { formatMoney } from '@/lib/format';

type RawMoney = { amount: string; currencyCode: string };

export type RawCustomer = {
  data?: {
    customer: {
      id: string;
      firstName: string | null;
      lastName: string | null;
      displayName: string | null;
      emailAddress: { emailAddress: string | null; marketingState?: string | null } | null;
      storeCreditAccounts: { nodes: { balance: RawMoney }[] } | null;
    } | null;
  } | null;
  errors?: { message: string }[];
};

export type Customer = {
  id: string;
  name: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  /** True only for SUBSCRIBED; every other EmailMarketingState reads as opted out. */
  acceptsMarketing: boolean;
  /** Preformatted, or null when the customer holds no store credit account. */
  storeCredit: string | null;
};

export function toCustomer(response: RawCustomer): Customer | null {
  const raw = response.data?.customer;
  if (!raw) return null;

  // displayName is Shopify's own "First Last", but it falls back to the email local part for
  // customers with no name set, which reads oddly in a greeting — so build it ourselves first.
  const composed = [raw.firstName, raw.lastName].filter(Boolean).join(' ').trim();
  const balance = raw.storeCreditAccounts?.nodes?.[0]?.balance ?? null;

  return {
    id: raw.id,
    name: composed || raw.displayName || null,
    firstName: raw.firstName ?? '',
    lastName: raw.lastName ?? '',
    email: raw.emailAddress?.emailAddress ?? null,
    acceptsMarketing: raw.emailAddress?.marketingState === 'SUBSCRIBED',
    storeCredit: balance ? formatMoney(balance.amount, balance.currencyCode) : null,
  };
}
