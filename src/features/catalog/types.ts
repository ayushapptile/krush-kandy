/** UI-facing product shape. Keeps components independent of the Shopify response. */
export type CatalogProduct = {
  id: string;
  title: string;
  handle: string;
  imageUrl: string | null;
  imageAlt: string | null;
  price: string;
  compareAtPrice: string | null;
  currencyCode: string;
  hasVideo: boolean;
  availableForSale: boolean;
  /** Unique variant option pairs, lowercased names — used for client-side filtering. */
  optionValues: { name: string; value: string }[];
};

export function hasDiscount(product: CatalogProduct): boolean {
  if (!product.compareAtPrice) return false;
  return Number(product.compareAtPrice) > Number(product.price);
}
