import { gql } from '@/store/api/gql';

/**
 * Resolves waitlisted variants directly, the way the engine's LocalWaitlist does — it stores
 * variant GIDs and queries variants, not products. Pre-order eligibility is a per-variant
 * fact (stock, purchasability, allocation), so a product-level query could not answer it.
 */
export const WAITLIST_VARIANTS = gql`
  query WaitlistVariants($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id
        title
        availableForSale
        quantityAvailable
        image {
          url
          altText
        }
        price {
          amount
          currencyCode
        }
        sellingPlanAllocations(first: 1) {
          nodes {
            sellingPlan {
              id
              name
            }
            remainingBalanceChargeAmount {
              amount
              currencyCode
            }
          }
        }
        product {
          id
          title
          handle
          featuredImage {
            url
            altText
          }
          media(first: 250) {
            nodes {
              mediaContentType
            }
          }
        }
      }
    }
  }
`;
