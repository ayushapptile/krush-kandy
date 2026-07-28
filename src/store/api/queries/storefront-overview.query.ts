import { gql } from '@/store/api/gql';
import { PRODUCT_FIELDS } from '@/store/api/queries/product-fields.fragment';

export const STOREFRONT_OVERVIEW = gql`
  ${PRODUCT_FIELDS}
  query StorefrontOverview($first: Int!) {
    shop {
      name
      paymentSettings {
        currencyCode
      }
    }
    products(first: $first) {
      nodes {
        ...ProductFields
      }
    }
  }
`;
