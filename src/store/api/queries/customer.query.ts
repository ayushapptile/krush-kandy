import { gql } from '@/store/api/gql';

/**
 * Store credit is read through `customer_read_store_credit_accounts`, which the headless
 * client already grants. A customer can hold one account per currency; the account screen
 * shows the first, matching production's single-balance row.
 */
export const CUSTOMER_QUERY = gql`
  query Customer {
    customer {
      id
      firstName
      lastName
      displayName
      emailAddress {
        emailAddress
        marketingState
      }
      storeCreditAccounts(first: 1) {
        nodes {
          balance {
            amount
            currencyCode
          }
        }
      }
    }
  }
`;
