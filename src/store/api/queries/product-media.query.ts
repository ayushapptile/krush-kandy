import { gql } from '@/store/api/gql';

export const PRODUCT_MEDIA = gql`
  query ProductMedia($handle: String!) {
    product(handle: $handle) {
      id
      title
      handle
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
