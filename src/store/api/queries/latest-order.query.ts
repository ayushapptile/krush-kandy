import { gql } from '@/store/api/gql';

/**
 * The most recent order, used to name the one just placed on our own confirmation screen.
 * Shopify's thank-you URL carries only the cart token, so the order number has to be looked
 * up rather than parsed out of it.
 *
 * `sortKey: ID` with `reverse` is the documented way to get the newest; the Customer Account
 * API exposes orders as an edges/node connection.
 */
export const LATEST_ORDER = gql`
  query LatestOrder {
    customer {
      orders(first: 1, sortKey: ID, reverse: true) {
        edges {
          node {
            id
            number
            processedAt
          }
        }
      }
    }
  }
`;
