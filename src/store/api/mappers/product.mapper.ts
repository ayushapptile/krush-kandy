import type { ShopifyFilter } from '@/features/catalog/filters';
import { hasVideoContentType } from '@/features/catalog/media';
import type { CatalogProduct } from '@/features/catalog/types';

type Money = { amount: string; currencyCode: string };

export type RawProduct = {
  id: string;
  title: string | null;
  handle: string | null;
  featuredImage: { url: string; altText: string | null } | null;
  priceRange: { minVariantPrice: Money };
  compareAtPriceRange?: { minVariantPrice: Money } | null;
  media?: { nodes: { mediaContentType: string }[] } | null;
  availableForSale?: boolean;
  variants?: {
    nodes: { availableForSale: boolean; selectedOptions: { name: string; value: string }[] }[];
  } | null;
};

export type RawStorefrontOverview = {
  shop: { name: string; paymentSettings: { currencyCode: string } };
  products: { nodes: RawProduct[] };
};

export type RawProductsByIds = {
  nodes: (RawProduct | null)[];
};

export type RawCollectionProducts = {
  collection: {
    handle: string;
    title: string;
    products: {
      nodes: RawProduct[];
      pageInfo: { hasNextPage: boolean };
      filters: ShopifyFilter[];
    };
  } | null;
};

export type RawProductSearch = {
  search: {
    totalCount: number;
    // `types: [PRODUCT]` still yields a union, so anything that is not a Product spreads
    // to `{}` rather than being dropped by the server.
    nodes: (RawProduct | Record<string, never>)[];
    pageInfo: { hasNextPage: boolean };
    productFilters: ShopifyFilter[];
  };
};

// compareAtPriceRange comes back as "0.0" when unset — treat that as no discount.
export function toCatalogProduct(raw: RawProduct): CatalogProduct {
  const compareAt = raw.compareAtPriceRange?.minVariantPrice.amount ?? null;
  return {
    id: raw.id,
    title: raw.title ?? '',
    handle: raw.handle ?? '',
    imageUrl: raw.featuredImage?.url ?? null,
    imageAlt: raw.featuredImage?.altText ?? null,
    price: raw.priceRange.minVariantPrice.amount,
    compareAtPrice: compareAt && Number(compareAt) > 0 ? compareAt : null,
    currencyCode: raw.priceRange.minVariantPrice.currencyCode,
    hasVideo: hasVideoContentType((raw.media?.nodes ?? []).map((node) => node.mediaContentType)),
    availableForSale: raw.availableForSale ?? true,
    optionValues: toOptionValues(raw),
  };
}

/**
 * Deduped option pairs across variants, names lowercased to match Shopify filter inputs.
 * Shopify gives single-variant products a placeholder option ("Title" / "Default Title");
 * dropping it here keeps it out of derived filters and anything else built on this.
 */
function toOptionValues(raw: RawProduct): { name: string; value: string }[] {
  const seen = new Set<string>();
  const pairs: { name: string; value: string }[] = [];

  (raw.variants?.nodes ?? []).forEach((variant) => {
    variant.selectedOptions.forEach((option) => {
      const name = option.name.toLowerCase();
      if (name === 'title' && option.value === 'Default Title') return;

      const key = `${name}::${option.value}`;
      if (seen.has(key)) return;
      seen.add(key);
      pairs.push({ name, value: option.value });
    });
  });

  return pairs;
}

export function toCatalogProducts(nodes: (RawProduct | null)[]): CatalogProduct[] {
  return nodes.filter((node): node is RawProduct => Boolean(node?.id)).map(toCatalogProduct);
}
