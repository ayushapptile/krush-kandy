import { useMemo } from 'react';
import { FlatList, View, type FlatListProps } from 'react-native';

import { ProductCard } from '@/features/catalog/components/product-card';
import type { CatalogProduct } from '@/features/catalog/types';

const DEFAULT_COLUMNS = 2;
const SPACER_ID = '__grid-spacer__';

type GridItem =
  { kind: 'product'; id: string; product: CatalogProduct } | { kind: 'spacer'; id: string };

type Props = {
  products: CatalogProduct[];
  favoriteIds?: string[];
  onProductPress?: (product: CatalogProduct, options: { playVideo: boolean }) => void;
  onToggleFavorite?: (product: CatalogProduct) => void;
  /** Flags one card, e.g. the product a live host is presenting right now. */
  badge?: { productId: string; label: string };
  /** More columns means smaller cards — the live sheet uses 3 to keep its height down. */
  columns?: number;
} & Pick<
  FlatListProps<GridItem>,
  | 'ListHeaderComponent'
  | 'ListEmptyComponent'
  | 'ListFooterComponent'
  | 'refreshing'
  | 'onRefresh'
  | 'onEndReached'
  | 'onEndReachedThreshold'
>;

/**
 * Pads the final row with invisible spacers. Cards are `flex-1`, so a lone item in the
 * last row would otherwise stretch across the full width instead of staying one column.
 */
function toGridItems(products: CatalogProduct[], columns: number): GridItem[] {
  const items: GridItem[] = products.map((product) => ({
    kind: 'product',
    id: product.id,
    product,
  }));

  const remainder = items.length % columns;
  if (remainder === 0) return items;

  for (let i = 0; i < columns - remainder; i += 1) {
    items.push({ kind: 'spacer', id: `${SPACER_ID}${i}` });
  }
  return items;
}

export function ProductGrid({
  products,
  favoriteIds = [],
  onProductPress,
  onToggleFavorite,
  badge,
  columns = DEFAULT_COLUMNS,
  ...listProps
}: Props) {
  const items = useMemo(() => toGridItems(products, columns), [products, columns]);

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      // FlatList cannot change numColumns on the fly, so remount when it does.
      key={columns}
      numColumns={columns}
      // Explicit px: production is a 16dp gutter with an 8dp gap, and NativeWind's
      // native rem is 14, so px-4/gap-2 would render 14dp/7dp.
      columnWrapperClassName="gap-[8px] px-[16px] pb-[16px]"
      contentContainerClassName="pb-6"
      renderItem={({ item }) =>
        item.kind === 'spacer' ? (
          <View className="flex-1" />
        ) : (
          <ProductCard
            product={item.product}
            isFavorite={favoriteIds.includes(item.id)}
            onPress={onProductPress}
            onToggleFavorite={onToggleFavorite}
            badge={badge && badge.productId === item.id ? badge.label : undefined}
          />
        )
      }
      {...listProps}
    />
  );
}
