import { gql } from '@/store/api/gql';
import { PRODUCT_FIELDS } from '@/store/api/queries/product-fields.fragment';

export const COLLECTION_PRODUCTS = gql`
  ${PRODUCT_FIELDS}
  query CollectionProducts($handle: String!, $first: Int!, $filters: [ProductFilter!]) {
    collection(handle: $handle) {
      handle
      title
      products(first: $first, filters: $filters) {
        nodes {
          ...ProductFields
        }
        pageInfo {
          hasNextPage
        }
        filters {
          id
          label
          type
          values {
            id
            label
            count
            input
          }
        }
      }
    }
  }
`;
