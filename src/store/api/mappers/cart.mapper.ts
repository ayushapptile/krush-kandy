type Money = { amount: string; currencyCode: string };

type RawCartLine = {
  id: string;
  quantity: number;
  sellingPlanAllocation?: {
    sellingPlan: { id: string; name: string };
    remainingBalanceChargeAmount?: Money | null;
  } | null;
  merchandise: {
    id: string;
    title: string;
    availableForSale: boolean;
    quantityAvailable: number | null;
    image: { url: string } | null;
    price: Money;
    product: { title: string; handle: string };
  };
};

export type RawCart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: Money; totalAmount: Money };
  lines: { nodes: RawCartLine[] };
} | null;

/**
 * A pre-order line. `paidNow` is what checkout authorises; `remaining` is taken after
 * fulfilment — production renders these as "Pre-authorized at X" and "Y on fulfilment".
 */
export type CartLinePreOrder = {
  sellingPlanId: string;
  name: string;
  paidNow: string;
  remaining: string;
  currencyCode: string;
};

export type CartLine = {
  id: string;
  quantity: number;
  /** Null for an ordinary line; set when the line was added on a selling plan. */
  preOrder: CartLinePreOrder | null;
  variantId: string;
  /** Variant option value, e.g. "0" — "Default Title" for single-variant products. */
  variantTitle: string;
  productTitle: string;
  productHandle: string;
  imageUrl: string | null;
  price: string;
  currencyCode: string;
  quantityAvailable: number | null;
};

export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  subtotal: string;
  currencyCode: string;
  lines: CartLine[];
};

export const EMPTY_CART: Cart = {
  id: '',
  checkoutUrl: '',
  totalQuantity: 0,
  subtotal: '0',
  currencyCode: 'USD',
  lines: [],
};

/**
 * Shopify reports only the balance left to charge, so what the buyer authorises now is the
 * line price minus that remainder.
 */
function toPreOrder(line: RawCartLine): CartLinePreOrder | null {
  const allocation = line.sellingPlanAllocation;
  if (!allocation) return null;

  const price = Number(line.merchandise.price.amount);
  const remaining = Number(allocation.remainingBalanceChargeAmount?.amount ?? 0);

  return {
    sellingPlanId: allocation.sellingPlan.id,
    name: allocation.sellingPlan.name,
    paidNow: String(Math.max(0, price - remaining)),
    remaining: String(remaining),
    currencyCode:
      allocation.remainingBalanceChargeAmount?.currencyCode ?? line.merchandise.price.currencyCode,
  };
}

export function toCart(raw: RawCart): Cart {
  if (!raw) return EMPTY_CART;

  return {
    id: raw.id,
    checkoutUrl: raw.checkoutUrl,
    totalQuantity: raw.totalQuantity,
    subtotal: raw.cost.subtotalAmount.amount,
    currencyCode: raw.cost.subtotalAmount.currencyCode,
    lines: raw.lines.nodes.map((line) => ({
      id: line.id,
      quantity: line.quantity,
      preOrder: toPreOrder(line),
      variantId: line.merchandise.id,
      variantTitle: line.merchandise.title,
      productTitle: line.merchandise.product.title,
      productHandle: line.merchandise.product.handle,
      imageUrl: line.merchandise.image?.url ?? null,
      price: line.merchandise.price.amount,
      currencyCode: line.merchandise.price.currencyCode,
      quantityAvailable: line.merchandise.quantityAvailable,
    })),
  };
}

/** Shopify returns mutation errors in `userErrors` with a 200 — surface them, don't ignore. */
export function firstUserError(errors: { message: string }[] | undefined): string | null {
  return errors?.[0]?.message ?? null;
}
