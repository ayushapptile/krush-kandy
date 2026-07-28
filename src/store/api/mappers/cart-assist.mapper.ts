import { ACTIVE_CART_KEY, CHECKED_OUT_CARTS_KEY } from '@/store/api/queries/cart-assist.query';

export type RawCartAssistMetafields = {
  data?: {
    customer?: {
      metafields?: ({ key: string; value: string | null } | null)[] | null;
    } | null;
  } | null;
  errors?: { message: string }[];
};

export type CartAssistState = {
  /** Cart token (not a GID) Apptile has on file for this customer, if any. */
  activeCartToken: string | null;
  /** Tokens of carts already converted to orders. Apptile keeps the last five. */
  checkedOutTokens: string[];
};

export const EMPTY_CART_ASSIST_STATE: CartAssistState = {
  activeCartToken: null,
  checkedOutTokens: [],
};

export function toCartAssistState(response: RawCartAssistMetafields): CartAssistState {
  const metafields = response.data?.customer?.metafields ?? [];
  const valueOf = (key: string) => metafields.find((field) => field?.key === key)?.value ?? null;

  const checkedOutRaw = valueOf(CHECKED_OUT_CARTS_KEY);
  let checkedOutTokens: string[] = [];
  if (checkedOutRaw) {
    try {
      const parsed = JSON.parse(checkedOutRaw);
      // The metafield is typed `json`, but it is written by several different callers — treat
      // anything that isn't a list of strings as no history rather than throwing.
      if (Array.isArray(parsed)) checkedOutTokens = parsed.filter((id) => typeof id === 'string');
    } catch {
      checkedOutTokens = [];
    }
  }

  return { activeCartToken: valueOf(ACTIVE_CART_KEY) || null, checkedOutTokens };
}
