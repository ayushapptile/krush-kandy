import { gql } from '@/store/api/gql';

/**
 * The shared-cart pointer Apptile keeps on the customer. Both keys live in the
 * `Apptile-CartAssist` namespace and are written by Apptile's backend with Admin credentials;
 * the app only reads them.
 *
 * `metafields(identifiers:)` returns one slot per identifier and leaves the slot null when the
 * metafield has no value — or when the definition is not readable by the Customer Account API,
 * in which case the whole query errors instead. The mapper treats both as "nothing to sync".
 */
export const CART_ASSIST_METAFIELDS = gql`
  query CartAssistMetafields($identifiers: [HasMetafieldsIdentifier!]!) {
    customer {
      metafields(identifiers: $identifiers) {
        key
        value
      }
    }
  }
`;

export const CART_ASSIST_NAMESPACE = 'Apptile-CartAssist';
export const ACTIVE_CART_KEY = 'smart_cart_id';
export const CHECKED_OUT_CARTS_KEY = 'smart_cart_checkedout_ids';

export const CART_ASSIST_IDENTIFIERS = [
  { namespace: CART_ASSIST_NAMESPACE, key: ACTIVE_CART_KEY },
  { namespace: CART_ASSIST_NAMESPACE, key: CHECKED_OUT_CARTS_KEY },
];
