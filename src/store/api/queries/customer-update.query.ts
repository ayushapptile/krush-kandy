import { gql } from '@/store/api/gql';

/**
 * Only the name fields, and that is the whole of what this API allows.
 *
 * Phone cannot be changed from the app at all: the Customer Account API has no phone-number
 * mutation of any kind (its only writes are `customerUpdate` and the address mutations), and
 * Shopify documents that `customerUpdate` will not set one either. Editing a phone needs the
 * Admin API, which means a backend endpoint rather than a client call.
 *
 * Email cannot change here either — it is the identity the passwordless sign-in is keyed to.
 */
export const CUSTOMER_UPDATE = gql`
  mutation CustomerUpdate($input: CustomerUpdateInput!) {
    customerUpdate(input: $input) {
      customer {
        id
        firstName
        lastName
      }
      userErrors {
        field
        message
      }
    }
  }
`;
