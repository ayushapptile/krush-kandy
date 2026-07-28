import { formatMoney, formatShortDate } from '@/lib/format';

type RawMoney = { amount: string; currencyCode: string };

type RawAttribute = { key?: string | null; value?: string | null };

type RawDetailLineItem = {
  id: string;
  title?: string | null;
  variantTitle?: string | null;
  quantity?: number | null;
  variantId?: string | null;
  customAttributes?: RawAttribute[] | null;
  image?: { url?: string | null; altText?: string | null } | null;
  price?: RawMoney | null;
  totalPrice?: RawMoney | null;
  totalDiscount?: RawMoney | null;
};

type RawTracking = { company?: string | null; number?: string | null; url?: string | null };

type RawFulfillment = {
  id: string;
  status?: string | null;
  estimatedDeliveryAt?: string | null;
  trackingInformation?: RawTracking[] | null;
};

type RawAddress = { formatted?: string[] | null; phoneNumber?: string | null } | null;

export type RawOrderDetail = {
  data?: {
    order?: {
      id: string;
      name?: string | null;
      processedAt?: string | null;
      cancelledAt?: string | null;
      financialStatus?: string | null;
      fulfillmentStatus?: string | null;
      statusPageUrl?: string | null;
      email?: string | null;
      subtotal?: RawMoney | null;
      totalShipping?: RawMoney | null;
      totalTax?: RawMoney | null;
      totalRefunded?: RawMoney | null;
      totalPrice?: RawMoney | null;
      discountApplications?: {
        edges?: ({ node?: { code?: string | null } | null } | null)[] | null;
      } | null;
      lineItems?: { edges?: ({ node?: RawDetailLineItem | null } | null)[] | null } | null;
      fulfillments?: { edges?: ({ node?: RawFulfillment | null } | null)[] | null } | null;
      shippingAddress?: RawAddress;
      billingAddress?: RawAddress;
    } | null;
  } | null;
  errors?: { message: string }[];
};

export type OrderDetailItem = {
  id: string;
  title: string;
  /** e.g. "S / Blush"; null when the product has a single variant. */
  variantTitle: string | null;
  /** Line-item custom attributes as "Key: value" lines (e.g. pre-order "Expires On"). */
  attributes: string[];
  quantity: number;
  /** For Buy Again; null when the variant no longer exists. */
  variantId: string | null;
  imageUrl: string | null;
  /** Preformatted "$10.00/ea"; null when the unit price is missing. */
  unitPrice: string | null;
  /** Preformatted line total. */
  lineTotal: string | null;
};

export type OrderTracking = {
  label: string;
  url: string | null;
};

export type OrderDetail = {
  id: string;
  /** "#269205" */
  name: string;
  /** "Jul 23, 2026"; empty when processedAt is absent. */
  date: string;
  /** Status card headline: "Confirmed" / "Fulfilled" / "Cancelled" / … */
  statusTitle: string;
  /** Status card supporting line. */
  statusCaption: string;
  tracking: OrderTracking[];
  items: OrderDetailItem[];
  itemCount: number;
  subtotal: string | null;
  /** "Free" when the order shipped for nothing. */
  shipping: string | null;
  /** Omitted from the UI when null (zero-tax orders). */
  tax: string | null;
  refunded: string | null;
  total: string;
  currencyCode: string;
  /** Order-level discount amount (sum of line discounts), preformatted; null when none. */
  discount: string | null;
  /** Codes applied to the order, e.g. ["APPTILE100"]; empty for automatic discounts. */
  discountCodes: string[];
  /** Sum of line-item discounts, preformatted; null when nothing was saved. */
  totalSavings: string | null;
  email: string | null;
  shippingAddress: string[] | null;
  billingAddress: string[] | null;
};

function money(value: RawMoney | null | undefined): string | null {
  return value ? formatMoney(value.amount, value.currencyCode) : null;
}

function toStatus(order: NonNullable<NonNullable<RawOrderDetail['data']>['order']>): {
  title: string;
  caption: string;
} {
  if (order.cancelledAt) {
    return {
      title: 'Cancelled',
      caption: `This order was cancelled on ${formatShortDate(order.cancelledAt)}.`,
    };
  }
  switch (order.fulfillmentStatus) {
    case 'FULFILLED':
      return { title: 'Fulfilled', caption: 'Your order is on its way or has been delivered.' };
    case 'PARTIALLY_FULFILLED':
      return { title: 'Partially fulfilled', caption: 'Part of your order is on its way.' };
    default:
      return { title: 'Confirmed', caption: "You'll receive an email when your order is ready." };
  }
}

export function toOrderDetail(response: RawOrderDetail): OrderDetail | null {
  const order = response.data?.order;
  if (!order) return null;

  const items = (order.lineItems?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is RawDetailLineItem => Boolean(node))
    .map((node) => ({
      id: node.id,
      title: node.title ?? 'Item',
      variantTitle: node.variantTitle ?? null,
      // A leading underscore is Shopify's convention for internal line-item properties
      // (e.g. `_cart_hold_expiry_time`) — hidden on the storefront, so hidden here too.
      attributes: (node.customAttributes ?? [])
        .filter((attr) => attr.key && attr.value && !attr.key.startsWith('_'))
        .map((attr) => `${attr.key}: ${attr.value}`),
      quantity: node.quantity ?? 1,
      variantId: node.variantId ?? null,
      imageUrl: node.image?.url ?? null,
      unitPrice: node.price
        ? `${formatMoney(node.price.amount, node.price.currencyCode)}/ea`
        : null,
      lineTotal: money(node.totalPrice),
    }));

  const currencyCode = order.totalPrice?.currencyCode ?? 'USD';

  // The "Subtotal" row shows the pre-discount line total (sum of line totalPrice). The API's
  // `order.subtotal` is the *net* subtotal — after both line- and order-level discounts — so
  // the discount is the gap between them. This captures a whole-order code (e.g. APPTILE100),
  // which never lands in any line's totalDiscount, as well as per-line discounts.
  const itemsSubtotal = (order.lineItems?.edges ?? [])
    .map((edge) => edge?.node?.totalPrice)
    .filter((value): value is RawMoney => Boolean(value))
    .reduce((sum, value) => sum + Number(value.amount), 0);
  const netSubtotal = Number(order.subtotal?.amount ?? itemsSubtotal);
  const savings = Math.max(0, itemsSubtotal - netSubtotal);

  const tracking = (order.fulfillments?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is RawFulfillment => Boolean(node))
    .flatMap((node) => node.trackingInformation ?? [])
    .filter((info) => info.number || info.url)
    .map((info) => ({
      label: [info.company, info.number].filter(Boolean).join(' · ') || 'Track shipment',
      url: info.url ?? null,
    }));

  const discountCodes = (order.discountApplications?.edges ?? [])
    .map((edge) => edge?.node?.code)
    .filter((code): code is string => Boolean(code));

  const shippingAmount = Number(order.totalShipping?.amount ?? 'NaN');
  const status = toStatus(order);

  return {
    id: order.id,
    name: order.name ?? 'Order',
    date: order.processedAt ? formatShortDate(order.processedAt) : '',
    statusTitle: status.title,
    statusCaption: status.caption,
    tracking,
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal:
      itemsSubtotal > 0 ? formatMoney(String(itemsSubtotal), currencyCode) : money(order.subtotal),
    shipping: shippingAmount === 0 ? 'Free' : money(order.totalShipping),
    tax: Number(order.totalTax?.amount ?? 0) > 0 ? money(order.totalTax) : null,
    refunded: Number(order.totalRefunded?.amount ?? 0) > 0 ? money(order.totalRefunded) : null,
    total: money(order.totalPrice) ?? '',
    currencyCode,
    discount: savings > 0 ? formatMoney(String(savings), currencyCode) : null,
    discountCodes,
    totalSavings: savings > 0 ? formatMoney(String(savings), currencyCode) : null,
    email: order.email ?? null,
    shippingAddress: order.shippingAddress?.formatted?.length
      ? order.shippingAddress.formatted
      : null,
    billingAddress: order.billingAddress?.formatted?.length ? order.billingAddress.formatted : null,
  };
}
