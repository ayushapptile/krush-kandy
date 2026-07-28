import { gql } from '@/store/api/gql';
import { PRODUCT_FIELDS } from '@/store/api/queries/product-fields.fragment';

/**
 * `search` rather than `products(query:)` for two reasons: it reports `totalCount`, which is
 * what the results header counts, and it returns `productFilters` in the same shape the
 * collection grids already use, so FilterSheet works unchanged.
 */
export const SEARCH_PRODUCTS = gql`
  ${PRODUCT_FIELDS}
  query SearchProducts($query: String!, $first: Int!, $productFilters: [ProductFilter!]) {
    search(query: $query, first: $first, types: [PRODUCT], productFilters: $productFilters) {
      totalCount
      nodes {
        ... on Product {
          ...ProductFields
        }
      }
      pageInfo {
        hasNextPage
      }
      productFilters {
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
`;
