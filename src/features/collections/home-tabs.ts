/**
 * Top tab strip on Home. The first tab is the Product Assist "push to app" feed from the
 * CDN; the rest are real Shopify collections resolved by handle.
 */
export type HomeTab =
  | { id: string; label: string; source: 'product-groups' }
  | { id: string; label: string; source: 'collection'; handle: string };

/**
 * Order and labels mirror exactly the published Krush Kandy app's Home top-tab strip:
 * HOME · NEW ARRIVALS · BEST SELLERS · FAVORITE BRANDS · FEATURED SHOPS · DENIM · JEWELRY.
 * The first "Home" tab is the Product Assist "push to app" feed (the app's curated home).
 *
 * Favorite Brands and Featured Shops are curated multi-collection landing pages in the
 * Apptile app, with no single Shopify collection. This app renders one collection per tab,
 * so each points at its lead collection (kancan-denim, womens-clothing) — same label, a
 * representative grid.
 *
 * A handle must match the store exactly — a wrong one resolves to null and the tab renders
 * empty with no error. Every handle below was verified against the storefront.
 */
export const HOME_TABS: HomeTab[] = [
  { id: 'home', label: 'Home', source: 'product-groups' },
  { id: 'new-arrivals', label: 'New Arrivals', source: 'collection', handle: 'new-arrivals' },
  { id: 'best-sellers', label: 'Best Sellers', source: 'collection', handle: 'best-sellers' },
  { id: 'favorite-brands', label: 'Favorite Brands', source: 'collection', handle: 'kancan-denim' },
  {
    id: 'featured-shops',
    label: 'Featured Shops',
    source: 'collection',
    handle: 'womens-clothing',
  },
  { id: 'denim', label: 'Denim', source: 'collection', handle: 'denim-jeans' },
  { id: 'jewelry', label: 'Jewelry', source: 'collection', handle: 'jewelry' },
];

export const DEFAULT_TAB_ID = HOME_TABS[0].id;
