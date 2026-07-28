import { hasVideoContentType } from '@/features/catalog/media';
import type { SellingPlan } from '@/store/api/mappers/media.mapper';

type Money = { amount: string; currencyCode: string };

type RawWaitlistVariant = {
  id: string;
  title: string;
  availableForSale: boolean;
  quantityAvailable: number | null;
  image: { url: string; altText: string | null } | null;
  price: Money;
  sellingPlanAllocations: {
    nodes: {
      sellingPlan: { id: string; name: string };
      remainingBalanceChargeAmount?: Money | null;
    }[];
  } | null;
  product: {
    id: string;
    title: string;
    handle: string;
    featuredImage: { url: string; altText: string | null } | null;
    media: { nodes: { mediaContentType: string }[] } | null;
  };
};

export type RawWaitlistVariants = { nodes: (RawWaitlistVariant | null)[] };

export type WaitlistItem = {
  variantId: string;
  variantLabel: string;
  productId: string;
  productTitle: string;
  productHandle: string;
  imageUrl: string | null;
  imageAlt: string | null;
  price: string;
  currencyCode: string;
  hasVideo: boolean;
  quantityAvailable: number | null;
  availableForSale: boolean;
  /** Present only when the store has enrolled this variant for pre-order. */
  sellingPlan: SellingPlan | null;
};

/**
 * Pre-order eligibility, evaluated per variant — the same three-part rule the PDP uses.
 * Kept here too so the Waitlist can decide without loading the whole product.
 */
export function canPreOrder(item: WaitlistItem): boolean {
  return (item.quantityAvailable ?? 0) <= 0 && item.availableForSale && !!item.sellingPlan;
}

export function toWaitlistItems(response: RawWaitlistVariants): WaitlistItem[] {
  return (response.nodes ?? [])
    .filter((node): node is RawWaitlistVariant => Boolean(node?.id))
    .map((node) => {
      const allocation = node.sellingPlanAllocations?.nodes?.[0] ?? null;
      return {
        variantId: node.id,
        variantLabel: node.title,
        productId: node.product.id,
        productTitle: node.product.title,
        productHandle: node.product.handle,
        // The variant's own image when it has one — a waitlist entry is for a specific
        // colour or size, so the product's featured image can be the wrong one.
        imageUrl: node.image?.url ?? node.product.featuredImage?.url ?? null,
        imageAlt: node.image?.altText ?? node.product.featuredImage?.altText ?? null,
        price: node.price.amount,
        currencyCode: node.price.currencyCode,
        hasVideo: hasVideoContentType(
          (node.product.media?.nodes ?? []).map((media) => media.mediaContentType)
        ),
        quantityAvailable: node.quantityAvailable,
        availableForSale: node.availableForSale,
        sellingPlan: allocation
          ? {
              id: allocation.sellingPlan.id,
              name: allocation.sellingPlan.name,
              remainingBalance: allocation.remainingBalanceChargeAmount?.amount ?? null,
              currencyCode: allocation.remainingBalanceChargeAmount?.currencyCode ?? null,
            }
          : null,
      };
    });
}
