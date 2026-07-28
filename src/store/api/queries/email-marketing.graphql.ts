import { gql } from '@/store/api/gql';

/**
 * Both act on the authenticated customer and take no arguments. They need the
 * `customer_write_customers` scope, which the headless client already grants.
 */
export const EMAIL_MARKETING_SUBSCRIBE = gql`
  mutation CustomerEmailMarketingSubscribe {
    customerEmailMarketingSubscribe {
      emailAddress {
        marketingState
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const EMAIL_MARKETING_UNSUBSCRIBE = gql`
  mutation CustomerEmailMarketingUnsubscribe {
    customerEmailMarketingUnsubscribe {
      emailAddress {
        marketingState
      }
      userErrors {
        field
        message
      }
    }
  }
`;
