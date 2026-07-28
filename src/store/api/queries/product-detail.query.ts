import { gql } from '@/store/api/gql';

export const PRODUCT_DETAIL = gql`
  query ProductDetail($handle: String!) {
    product(handle: $handle) {
      id
      title
      handle
      description
      descriptionHtml
      availableForSale
      totalInventory
      options {
        name
        values
      }
      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
      }
      compareAtPriceRange {
        minVariantPrice {
          amount
          currencyCode
        }
      }
      variants(first: 100) {
        nodes {
          id
          title
          availableForSale
          quantityAvailable
          selectedOptions {
            name
            value
          }
          # Present only on variants the pre-order integration has enrolled — the app's
          # signal that a sold-out variant can still be pre-authorised.
          sellingPlanAllocations(first: 1) {
            nodes {
              sellingPlan {
                id
                name
              }
              priceAdjustments {
                perDeliveryPrice {
                  amount
                }
              }
              remainingBalanceChargeAmount {
                amount
                currencyCode
              }
            }
          }
        }
      }
      media(first: 250) {
        nodes {
          mediaContentType
          alt
          previewImage {
            url
          }
          ... on MediaImage {
            id
            image {
              url
              altText
            }
          }
          ... on Video {
            id
            sources {
              url
              mimeType
              width
              height
            }
          }
          ... on ExternalVideo {
            id
            embeddedUrl
            host
          }
        }
      }
    }
  }
`;
