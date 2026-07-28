import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { ProductGrid, type CatalogProduct } from '@/features/catalog';
import { Colors } from '@/theme';

type Props = {
  visible: boolean;
  products: CatalogProduct[];
  favoriteIds: string[];
  /** The product the host is presenting; flagged in the grid. */
  activeProductId: string | null;
  onClose: () => void;
  onSelect: (product: CatalogProduct) => void;
  onToggleFavorite: (product: CatalogProduct) => void;
};

/**
 * Everything the host has featured this stream, as the catalogue grid rather than a bespoke list —
 * same cards as Shop and Collection. The grid's video affordance is bypassed: a tap always opens
 * the buy sheet, because leaving the stream to watch a product video defeats the point.
 */
export function LiveShopSheet({
  visible,
  products,
  favoriteIds,
  activeProductId,
  onClose,
  onSelect,
  onToggleFavorite,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="flex-1"
          style={{ backgroundColor: Colors.backdrop }}
          onPress={onClose}
        />
        <View
          className="h-[52%] rounded-t-[16px] bg-white"
          style={{ paddingBottom: insets.bottom }}
        >
          <View className="flex-row items-center justify-between px-4 pb-2 pt-4">
            <Text className="font-sans-bold text-[20px] text-ink">All Products</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              hitSlop={10}
            >
              <Ionicons name="close" size={26} color={Colors.ink} />
            </Pressable>
          </View>

          <ProductGrid
            products={products}
            favoriteIds={favoriteIds}
            columns={3}
            badge={activeProductId ? { productId: activeProductId, label: 'LIVE' } : undefined}
            onProductPress={(product) => onSelect(product)}
            onToggleFavorite={onToggleFavorite}
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center py-24">
                <Text className="text-center font-sans text-[15px] text-muted">
                  No products added to this stream yet.
                </Text>
              </View>
            }
          />
        </View>
      </View>
    </Modal>
  );
}
