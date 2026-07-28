import { gql } from '@/store/api/gql';

/**
 * The customer's orders, newest first — `sortKey: ID` with `reverse` is the documented way,
 * same as LATEST_ORDER. Note the Customer Account API names the human-facing identifier
 * `name`/`number`, not the Storefront API's `orderNumber`.
 *
 * `pageInfo` is requested so a cursor load-more can be added later without a schema change.
 */
export const ORDER_HISTORY = gql`
  query OrderHistory($first: Int!, $after: String) {
    customer {
      orders(first: $first, after: $after, sortKey: ID, reverse: true) {
        pageInfo {
          hasNextPage
          endCursor
        }
        edges {
          node {
            id
            name
            number
            processedAt
            cancelledAt
            financialStatus
            fulfillmentStatus
            statusPageUrl
            totalPrice {
              amount
              currencyCode
            }
          }
        }
      }
    }
  }
`;
