import { formatMoney, formatShortDate } from '@/lib/format';

type RawMoney = { amount: string; currencyCode: string };

type RawOrderNode = {
  id: string;
  name?: string | null;
  number?: number | null;
  processedAt?: string | null;
  cancelledAt?: string | null;
  financialStatus?: string | null;
  fulfillmentStatus?: string | null;
  statusPageUrl?: string | null;
  totalPrice?: RawMoney | null;
};

export type RawOrderHistory = {
  data?: {
    customer?: {
      orders?: {
        pageInfo?: { hasNextPage?: boolean; endCursor?: string | null } | null;
        edges?: ({ node?: RawOrderNode | null } | null)[] | null;
      } | null;
    } | null;
  } | null;
  errors?: { message: string }[];
};

export type OrderSummary = {
  id: string;
  /** As shown on the order, e.g. "#1001"; falls back to "Order <number>". */
  name: string;
  /** Preformatted "Jul 27, 2026"; empty string when processedAt is absent. */
  date: string;
  /** Preformatted "$79.90", or null when totalPrice is missing. */
  total: string | null;
  /** e.g. "Paid • Fulfilled", or "Cancelled" once cancelledAt is set. */
  status: string | null;
  statusPageUrl: string | null;
};

export type OrderHistory = {
  orders: OrderSummary[];
  hasNextPage: boolean;
  endCursor: string | null;
};

/** "PARTIALLY_FULFILLED" → "Partially fulfilled". */
function toLabel(value: string): string {
  const words = value.toLowerCase().replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function toStatus(node: RawOrderNode): string | null {
  // Cancellation supersedes the payment/fulfillment pair — "Refunded • Unfulfilled" on a
  // cancelled order reads like something still owed.
  if (node.cancelledAt) return 'Cancelled';
  const parts = [node.financialStatus, node.fulfillmentStatus].filter(Boolean) as string[];
  return parts.length ? parts.map(toLabel).join(' • ') : null;
}

export function toOrderHistory(response: RawOrderHistory): OrderHistory {
  const connection = response.data?.customer?.orders;
  const orders = (connection?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is RawOrderNode => Boolean(node))
    .map((node) => ({
      id: node.id,
      name: node.name ?? (node.number != null ? `Order ${node.number}` : 'Order'),
      date: node.processedAt ? formatShortDate(node.processedAt) : '',
      total: node.totalPrice
        ? formatMoney(node.totalPrice.amount, node.totalPrice.currencyCode)
        : null,
      status: toStatus(node),
      statusPageUrl: node.statusPageUrl ?? null,
    }));

  return {
    orders,
    hasNextPage: connection?.pageInfo?.hasNextPage ?? false,
    endCursor: connection?.pageInfo?.endCursor ?? null,
  };
}
