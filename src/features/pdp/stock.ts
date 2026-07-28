/** Production shows "Hurry! Only a few pieces left." — threshold is a guess, not measurable. */
export const LOW_STOCK_THRESHOLD = 10;

export function isLowStock(totalInventory: number | null, availableForSale: boolean): boolean {
  if (!availableForSale || totalInventory === null) return false;
  return totalInventory > 0 && totalInventory <= LOW_STOCK_THRESHOLD;
}
