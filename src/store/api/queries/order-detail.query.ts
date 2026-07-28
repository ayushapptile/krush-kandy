import { gql } from '@/store/api/gql';

/**
 * One order, in full, for the native order detail screen. Every field verified against the
 * Customer Account API reference — the API scopes `order(id:)` to the authenticated
 * customer's own orders, so no ownership check is needed on our side.
 */
export const ORDER_DETAIL = gql`
  query OrderDetail($id: ID!) {
    order(id: $id) {
      id
      name
      processedAt
      cancelledAt
      financialStatus
      fulfillmentStatus
      statusPageUrl
      email
      subtotal {
        amount
        currencyCode
      }
      totalShipping {
        amount
        currencyCode
      }
      totalTax {
        amount
        currencyCode
      }
      totalRefunded {
        amount
        currencyCode
      }
      totalPrice {
        amount
        currencyCode
      }
      discountApplications(first: 10) {
        edges {
          node {
            ... on DiscountCodeApplication {
              code
            }
          }
        }
      }
      lineItems(first: 50) {
        edges {
          node {
            id
            title
            variantTitle
            quantity
            variantId
            customAttributes {
              key
              value
            }
            image {
              url
              altText
            }
            price {
              amount
              currencyCode
            }
            totalPrice {
              amount
              currencyCode
            }
            totalDiscount {
              amount
              currencyCode
            }
          }
        }
      }
      fulfillments(first: 10) {
        edges {
          node {
            id
            status
            estimatedDeliveryAt
            trackingInformation {
              company
              number
              url
            }
          }
        }
      }
      shippingAddress {
        formatted(withName: true)
        phoneNumber
      }
      billingAddress {
        formatted(withName: true)
        phoneNumber
      }
    }
  }
`;
