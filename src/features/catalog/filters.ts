import type { CatalogProduct } from '@/features/catalog/types';

export type ShopifyFilterType = 'LIST' | 'PRICE_RANGE' | 'BOOLEAN';

export type ShopifyFilterValue = {
  id: string;
  label: string;
  count: number;
  /** Shopify returns this as a JSON string, ready to hand back as a ProductFilter. */
  input: string;
};

export type ShopifyFilter = {
  id: string;
  label: string;
  type: ShopifyFilterType;
  values: ShopifyFilterValue[];
};

export const AVAILABILITY_FILTER_ID = 'filter.v.availability';

/** Shopify's `input` is a JSON string; `products(filters:)` wants the parsed object. */
export function toProductFilters(inputs: string[]): Record<string, unknown>[] {
  return inputs.flatMap((input) => {
    try {
      return [JSON.parse(input) as Record<string, unknown>];
    } catch {
      return [];
    }
  });
}

/**
 * Production's sheet shows a single "Show In Stock Only" checkbox rather than the raw
 * In stock / Out of stock pair, so pull that one value out and render the rest as chips.
 */
export function findInStockValue(filters: ShopifyFilter[]): ShopifyFilterValue | null {
  const availability = filters.find((filter) => filter.id === AVAILABILITY_FILTER_ID);
  if (!availability) return null;
  return (
    availability.values.find((value) => {
      try {
        return (JSON.parse(value.input) as { available?: boolean }).available === true;
      } catch {
        return false;
      }
    }) ?? null
  );
}

/** Chip groups: every LIST filter except availability (which becomes the checkbox). */
export function chipFilters(filters: ShopifyFilter[]): ShopifyFilter[] {
  return filters.filter((filter) => filter.type === 'LIST' && filter.id !== AVAILABILITY_FILTER_ID);
}

type ParsedFilter = { available?: boolean; variantOption?: { name: string; value: string } };

function parse(input: string): ParsedFilter | null {
  try {
    return JSON.parse(input) as ParsedFilter;
  } catch {
    return null;
  }
}

/**
 * Builds the same filter shape Shopify returns, but from products we already hold.
 * Needed for the CDN product-group feed: it resolves via `nodes(ids:)`, which has no
 * `filters` field, so Home's filter button would otherwise be missing on that tab.
 */
export function deriveFilters(products: CatalogProduct[]): ShopifyFilter[] {
  if (products.length === 0) return [];

  const inStockCount = products.filter((product) => product.availableForSale).length;
  const filters: ShopifyFilter[] = [];

  if (inStockCount > 0) {
    filters.push({
      id: AVAILABILITY_FILTER_ID,
      label: 'Availability',
      type: 'LIST',
      values: [
        {
          id: `${AVAILABILITY_FILTER_ID}.true`,
          label: 'In stock',
          count: inStockCount,
          input: JSON.stringify({ available: true }),
        },
      ],
    });
  }

  // Group option values by option name, preserving first-seen order.
  const byName = new Map<string, Map<string, number>>();
  products.forEach((product) => {
    product.optionValues.forEach(({ name, value }) => {
      if (!byName.has(name)) byName.set(name, new Map());
      const values = byName.get(name)!;
      values.set(value, (values.get(value) ?? 0) + 1);
    });
  });

  byName.forEach((values, name) => {
    filters.push({
      id: `filter.v.option.${name}`,
      label: name.charAt(0).toUpperCase() + name.slice(1),
      type: 'LIST',
      values: [...values.entries()].map(([value, count]) => ({
        id: `filter.v.option.${name}.${value}`,
        label: value,
        count,
        input: JSON.stringify({ variantOption: { name, value } }),
      })),
    });
  });

  return filters;
}

/**
 * Client-side equivalent of Shopify's filtering semantics: OR within a filter group,
 * AND across groups.
 */
export function matchesFilters(product: CatalogProduct, inputs: string[]): boolean {
  if (inputs.length === 0) return true;

  const parsed = inputs.map(parse).filter((value): value is ParsedFilter => value !== null);
  const groups = new Map<string, ParsedFilter[]>();

  parsed.forEach((filter) => {
    const key = filter.variantOption ? `option:${filter.variantOption.name}` : 'available';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(filter);
  });

  for (const group of groups.values()) {
    const anyMatch = group.some((filter) => {
      if (filter.available !== undefined) return product.availableForSale === filter.available;
      if (filter.variantOption) {
        const { name, value } = filter.variantOption;
        return product.optionValues.some(
          (option) => option.name === name.toLowerCase() && option.value === value
        );
      }
      return false;
    });
    if (!anyMatch) return false;
  }

  return true;
}
