import { gql } from '@/store/api/gql';

export const PRODUCT_FIELDS = gql`
  fragment ProductFields on Product {
    id
    title
    handle
    availableForSale
    variants(first: 100) {
      nodes {
        availableForSale
        selectedOptions {
          name
          value
        }
      }
    }
    featuredImage {
      url
      altText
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
    # Videos are appended after images, so a small window misses them entirely.
    # Only mediaContentType is selected, so 250 nodes still costs ~5 points per product.
    media(first: 250) {
      nodes {
        mediaContentType
      }
    }
  }
`;
