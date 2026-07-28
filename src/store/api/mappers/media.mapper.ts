import { isVideoContentType, type ProductMediaItem } from '@/features/catalog/media';

import { type DescriptionBlock, parseDescription } from './description';

type RawVideoSource = { url: string; mimeType: string; width: number; height: number };

type RawMediaNode = {
  mediaContentType: string;
  alt: string | null;
  previewImage: { url: string } | null;
  id?: string;
  image?: { url: string; altText: string | null } | null;
  sources?: RawVideoSource[] | null;
  embeddedUrl?: string | null;
  host?: string | null;
};

export type RawProductMedia = {
  product: {
    id: string;
    title: string;
    handle: string;
    media: { nodes: RawMediaNode[] };
  } | null;
};

export type ProductMedia = {
  id: string;
  title: string;
  handle: string;
  media: ProductMediaItem[];
};

type Money = { amount: string; currencyCode: string };

type RawSellingPlanAllocation = {
  sellingPlan: { id: string; name: string };
  remainingBalanceChargeAmount?: { amount: string; currencyCode: string } | null;
};

type RawVariant = {
  id: string;
  title: string;
  availableForSale: boolean;
  quantityAvailable: number | null;
  selectedOptions: { name: string; value: string }[];
  sellingPlanAllocations?: { nodes: RawSellingPlanAllocation[] } | null;
};

export type RawProductDetail = {
  product:
    | (RawProductMedia['product'] & {
        description: string | null;
        descriptionHtml: string | null;
        availableForSale: boolean;
        totalInventory: number | null;
        options: { name: string; values: string[] }[];
        priceRange: { minVariantPrice: Money };
        compareAtPriceRange?: { minVariantPrice: Money } | null;
        variants: { nodes: RawVariant[] };
      })
    | null;
};

export type ProductOption = { name: string; values: string[] };

/** The pre-order plan a sold-out variant can be bought on, if the store enrolled it. */
export type SellingPlan = {
  id: string;
  name: string;
  /** Charged after fulfilment; the rest is authorised at checkout. */
  remainingBalance: string | null;
  currencyCode: string | null;
};

export type ProductVariant = {
  id: string;
  label: string;
  availableForSale: boolean;
  quantityAvailable: number | null;
  sellingPlan: SellingPlan | null;
  /** The full combination this variant represents, e.g. Size=SM, Color=Wine. */
  selectedOptions: { name: string; value: string }[];
};

export type ProductDetail = ProductMedia & {
  description: DescriptionBlock[];
  availableForSale: boolean;
  totalInventory: number | null;
  price: string;
  compareAtPrice: string | null;
  currencyCode: string;
  /** Every selectable option, in Shopify's order — one selector row each. */
  options: ProductOption[];
  variants: ProductVariant[];
};

function toSellingPlan(raw: RawSellingPlanAllocation | null): SellingPlan | null {
  if (!raw) return null;
  return {
    id: raw.sellingPlan.id,
    name: raw.sellingPlan.name,
    remainingBalance: raw.remainingBalanceChargeAmount?.amount ?? null,
    currencyCode: raw.remainingBalanceChargeAmount?.currencyCode ?? null,
  };
}

/** Prefer the largest mp4 — HLS/DASH manifests need a streaming player. */
function pickVideoUrl(sources: RawVideoSource[] | null | undefined): string | null {
  if (!sources?.length) return null;
  const mp4 = sources
    .filter((source) => source.mimeType === 'video/mp4')
    .sort((a, b) => b.width - a.width);
  return mp4[0]?.url ?? sources[0].url;
}

function toMediaItem(node: RawMediaNode, index: number): ProductMediaItem {
  const isVideo = isVideoContentType(node.mediaContentType);
  const kind = !isVideo
    ? 'image'
    : node.mediaContentType === 'EXTERNAL_VIDEO'
      ? 'external-video'
      : 'video';

  return {
    id: node.id ?? `${node.mediaContentType}-${index}`,
    kind,
    alt: node.alt ?? node.image?.altText ?? null,
    posterUrl: node.image?.url ?? node.previewImage?.url ?? null,
    videoUrl: kind === 'video' ? pickVideoUrl(node.sources) : null,
    embeddedUrl: kind === 'external-video' ? (node.embeddedUrl ?? null) : null,
  };
}

/**
 * Videos first, then images — the engine widget does `[...videos, ...images]`, and the
 * production PDP confirms it (it opens on dot 2, the first image, with the video at 0).
 * Items whose URL can't be resolved are dropped, matching the widget.
 */
function toOrderedMedia(nodes: RawMediaNode[]): ProductMediaItem[] {
  const videos: ProductMediaItem[] = [];
  const images: ProductMediaItem[] = [];

  nodes.forEach((node, index) => {
    const item = toMediaItem(node, index);
    if (item.kind === 'image') {
      if (item.posterUrl) images.push(item);
      return;
    }
    if (item.videoUrl || item.embeddedUrl || item.posterUrl) videos.push(item);
  });

  return [...videos, ...images];
}

export function toProductMedia(response: RawProductMedia, handle: string): ProductMedia {
  const product = response.product;
  return {
    id: product?.id ?? '',
    title: product?.title ?? '',
    handle: product?.handle ?? handle,
    media: toOrderedMedia(product?.media.nodes ?? []),
  };
}

export function toProductDetail(response: RawProductDetail, handle: string): ProductDetail {
  const product = response.product;
  const compareAt = product?.compareAtPriceRange?.minVariantPrice.amount ?? null;

  return {
    ...toProductMedia({ product: product ?? null }, handle),
    description: parseDescription(product?.descriptionHtml || (product?.description ?? '')),
    availableForSale: product?.availableForSale ?? false,
    totalInventory: product?.totalInventory ?? null,
    price: product?.priceRange.minVariantPrice.amount ?? '0',
    compareAtPrice: compareAt && Number(compareAt) > 0 ? compareAt : null,
    currencyCode: product?.priceRange.minVariantPrice.currencyCode ?? 'USD',
    options: toOptions(product?.options ?? []),
    variants: (product?.variants.nodes ?? []).map((variant) => ({
      id: variant.id,
      label: variant.title,
      availableForSale: variant.availableForSale,
      quantityAvailable: variant.quantityAvailable,
      sellingPlan: toSellingPlan(variant.sellingPlanAllocations?.nodes?.[0] ?? null),
      selectedOptions: variant.selectedOptions,
    })),
  };
}

/** Production orders the selectors Color, then Size, then anything else. */
const OPTION_ORDER = ['color', 'colour', 'size'];

function optionRank(name: string): number {
  const index = OPTION_ORDER.indexOf(name.toLowerCase());
  return index === -1 ? OPTION_ORDER.length : index;
}

/**
 * Shopify gives single-variant products a placeholder option ("Title" with the single
 * value "Default Title"). It is not a real choice, so it must not become a selector row.
 * The store's own option order varies per product, so it is normalised here rather than
 * trusted.
 */
function toOptions(options: ProductOption[]): ProductOption[] {
  return options
    .filter(
      (option) =>
        !(
          option.values.length < 2 &&
          (option.name === 'Title' || option.values[0] === 'Default Title')
        )
    )
    .sort((a, b) => optionRank(a.name) - optionRank(b.name));
}
