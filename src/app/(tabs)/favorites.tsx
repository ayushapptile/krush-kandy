import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { SectionHeader } from '@/components/ui/section-header';
import { Text } from '@/components/ui/text';
import { ProductGrid, type CatalogProduct } from '@/features/catalog';
import { useFavorites } from '@/features/favorites';
import { AppHeader } from '@/features/storefront';
import { useGetProductsByIdsQuery } from '@/store/api/shopify.api';
import { Colors } from '@/theme';

export default function FavoritesScreen() {
  const { favoriteIds, toggle } = useFavorites();

  // Favourites are stored as product GIDs, which this endpoint already resolves.
  const { data: products = [], isLoading } = useGetProductsByIdsQuery(favoriteIds, {
    skip: favoriteIds.length === 0,
  });

  function openProduct(product: CatalogProduct, { playVideo }: { playVideo: boolean }) {
    router.push({
      pathname: '/product/[handle]',
      params: { handle: product.handle, ...(playVideo ? { playVideo: '1' } : {}) },
    });
  }

  /**
   * Counted from what resolved, not from the stored ids. A favourited product that has since
   * been deleted or unpublished comes back as null from `nodes()` and is filtered out, so
   * trusting the id count showed "2 saved" above an empty grid. The ids are left in storage
   * rather than pruned — null also means "temporarily unpublished", and that should come back.
   */
  const showEmptyState = !isLoading && products.length === 0;

  return (
    <View className="flex-1 bg-white">
      <AppHeader />

      {showEmptyState ? (
        // Copy is production's, verbatim.
        <EmptyState
          title="There's nothing in your favorites."
          message="If there's a product you like, tap the star, and it will show up in the list here!"
          actionLabel="Explore Products"
          onAction={() => router.replace('/')}
        />
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={Colors.brand} />
        </View>
      ) : (
        <ProductGrid
          products={products}
          favoriteIds={favoriteIds}
          onProductPress={openProduct}
          onToggleFavorite={(product) => toggle(product.id)}
          ListHeaderComponent={
            <SectionHeader
              title="Favorites"
              action={<Text className="text-sm text-muted">{products.length} saved</Text>}
            />
          }
        />
      )}
    </View>
  );
}
