import type { ProductVariant } from '@/store/api/mappers/media.mapper';

/** Chosen value per option name, e.g. `{ Size: 'SM', Color: 'Wine' }`. */
export type OptionSelection = Record<string, string>;

/**
 * A Shopify variant is a full combination of option values, so the selected variant is
 * whichever one matches every chosen value.
 */
export function findVariant(
  variants: ProductVariant[],
  selection: OptionSelection
): ProductVariant | null {
  return (
    variants.find((variant) =>
      variant.selectedOptions.every((option) => selection[option.name] === option.value)
    ) ?? null
  );
}

/** The variant you would get by changing one option and keeping the rest. */
export function variantForValue(
  variants: ProductVariant[],
  selection: OptionSelection,
  optionName: string,
  value: string
): ProductVariant | null {
  return findVariant(variants, { ...selection, [optionName]: value });
}

/**
 * Preselects the first purchasable combination so Add to Cart is actionable on open,
 * falling back to the first variant when the whole product is sold out.
 */
export function initialSelection(variants: ProductVariant[]): OptionSelection {
  const variant = variants.find((candidate) => candidate.availableForSale) ?? variants[0];
  if (!variant) return {};
  return Object.fromEntries(variant.selectedOptions.map((option) => [option.name, option.value]));
}

/** Nothing left, or a combination Shopify does not sell at all. */
export function isWaitlist(variant: ProductVariant | null): boolean {
  // A variant can be 0-left but still purchasable (inventoryPolicy CONTINUE), which
  // would otherwise read as "0 Left".
  return !variant || !variant.availableForSale || variant.quantityAvailable === 0;
}
