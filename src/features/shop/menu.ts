/**
 * The Shop tab's category tree for Krush Kandy. Top-level order follows the published KK
 * app's Shop menu (New Arrivals, Denim, Clothing, Jewelry, Favorite Brands, Best Sellers,
 * …); subcategories and handles come from the store's `main-menu` navigation plus the
 * brand/denim collections the app curates.
 *
 * A `handle` is the collection a row opens; `children` makes the row a submenu, and a row
 * with both opens a "View All" entry for its own handle first. A grouping-only row (children,
 * no handle) just expands. Every handle was verified against the live storefront — a wrong
 * one resolves to null and renders an empty grid with no error.
 */
export type MenuNode = {
  title: string;
  /** Collection to open. Absent on grouping-only rows. */
  handle?: string;
  children?: MenuNode[];
};

export const SHOP_MENU: MenuNode[] = [
  { title: 'New Arrivals', handle: 'new-arrivals' },
  {
    title: 'Denim',
    handle: 'denim-jeans',
    children: [
      { title: 'Judy Blue', handle: 'judy-blue-denim' },
      { title: 'KanCan', handle: 'kancan-denim' },
      { title: 'Risen', handle: 'risen-denim-1' },
      { title: 'Vervet', handle: 'vervet-denim-1' },
      { title: 'Wide Leg', handle: 'wide-leg' },
      { title: 'Flare', handle: 'flare-jeans' },
      { title: 'Bootcut', handle: 'bootcut-jeans' },
    ],
  },
  {
    title: 'Clothing',
    handle: 'womens-clothing',
    children: [
      { title: 'Tops', handle: 'trendy-tops-women' },
      { title: 'Bottoms', handle: 'bottoms' },
      { title: 'Dresses', handle: 'boutique-dresses' },
    ],
  },
  {
    title: 'Jewelry',
    handle: 'jewelry',
    children: [
      { title: 'Necklaces', handle: 'trendy-necklaces' },
      { title: 'Earrings', handle: 'trendy-earrings' },
      { title: 'Bracelets', handle: 'trendy-bracelets' },
      { title: 'Rings', handle: 'rings' },
      { title: 'Dainty Jewelry', handle: 'dainty-jewelry' },
      { title: 'Charms & Pendants', handle: 'krush-kouture-charms-pendants' },
      { title: 'Gemstone Sterling Silver', handle: 'gemstone-sterling-silver-jewelry' },
    ],
  },
  {
    // Grouping-only (no single collection): the KK app curates brands, so this just expands.
    title: 'Favorite Brands',
    children: [
      { title: 'KanCan', handle: 'kancan-denim' },
      { title: 'Risen', handle: 'risen-denim-1' },
      { title: 'Vervet', handle: 'vervet-denim-1' },
      { title: 'POL', handle: 'pol-collection-feminine-trendy-everyday-chic' },
      { title: 'Niki Biki', handle: 'niki-biki' },
    ],
  },
  { title: 'Best Sellers', handle: 'best-sellers' },
  { title: 'Shoes', handle: 'trendy-shoes-for-women' },
  {
    title: 'Accessories',
    handle: 'clothing-accessories',
    children: [
      { title: 'Belts', handle: 'belts-for-women' },
      { title: 'Bralettes', handle: 'bralettes' },
      { title: 'Hair Accessories', handle: 'hair-accessories' },
      { title: 'Hats', handle: 'trendy-hats' },
      { title: 'Purses & Bags', handle: 'purses-handbags' },
      { title: 'Scarves', handle: 'scarves-1' },
    ],
  },
  {
    title: 'Health & Beauty',
    handle: 'beauty',
    children: [
      { title: 'Nails', handle: 'nails' },
      { title: 'Vitamins & Minerals', handle: 'vitamins-minerals' },
    ],
  },
  {
    title: 'Influencer Collections',
    children: [
      { title: 'Brandi Collection', handle: 'brandi-collection' },
      { title: 'Cortney Collection', handle: 'the-cortney-swann-collection' },
      { title: 'Princess Glitterhead', handle: 'princess-glitter-head-collection' },
    ],
  },
  { title: 'Plus Size', handle: 'plus-size-womens-clothing' },
  { title: 'Sale', handle: 'sale' },
];

/** Rows to show for a node: its own "View All" first, then its children. */
export function submenuRows(node: MenuNode): MenuNode[] {
  const viewAll: MenuNode[] = node.handle ? [{ title: 'View All', handle: node.handle }] : [];
  return [...viewAll, ...(node.children ?? [])];
}
