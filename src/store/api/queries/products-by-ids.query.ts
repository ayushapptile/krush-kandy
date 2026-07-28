import { gql } from '@/store/api/gql';
import { PRODUCT_FIELDS } from '@/store/api/queries/product-fields.fragment';

export const PRODUCTS_BY_IDS = gql`
  ${PRODUCT_FIELDS}
  query ProductsByIds($ids: [ID!]!) {
    nodes(ids: $ids) {
      ...ProductFields
    }
  }
`;
