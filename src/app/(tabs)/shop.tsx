import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, FlatList, Pressable, View } from 'react-native';

import { SectionHeader } from '@/components/ui/section-header';
import { Text } from '@/components/ui/text';
import { ProductCard, type CatalogProduct } from '@/features/catalog';
import { useCollectionFeed } from '@/features/collections';
import { useFavorites } from '@/features/favorites';
import { MenuRow, SHOP_MENU, submenuRows, type MenuNode } from '@/features/shop';
import { AppHeader, SearchPill } from '@/features/storefront';
import { Colors } from '@/theme';

const DROPS_LIMIT = 10;
const DROP_CARD_WIDTH = 170;

/** Search pill + horizontal "Latest Drops" carousel — the Shop tab's top-level header. */
function ShopHeader() {
  const { products } = useCollectionFeed('new-arrivals');
  const { favoriteIds, toggle } = useFavorites();
  const drops = products.slice(0, DROPS_LIMIT);

  const openProduct = useCallback(
    (product: CatalogProduct, { playVideo }: { playVideo: boolean }) => {
      router.push({
        pathname: '/product/[handle]',
        params: { handle: product.handle, ...(playVideo ? { playVideo: '1' } : {}) },
      });
    },
    []
  );

  return (
    <View>
      <SearchPill />
      {drops.length > 0 && (
        <>
          <SectionHeader
            title="Latest Drops"
            action={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="View all latest drops"
                onPress={() =>
                  router.push({
                    pathname: '/collection/[handle]',
                    params: { handle: 'new-arrivals' },
                  })
                }
                className="active:opacity-60"
              >
                <Text className="text-sm font-sans-semibold text-brand">View All</Text>
              </Pressable>
            }
          />
          <FlatList
            horizontal
            data={drops}
            keyExtractor={(product) => product.id}
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-[12px] px-[16px] pb-[12px]"
            renderItem={({ item }) => (
              // flexDirection row so the flex-1 ProductCard fills this fixed width and keeps
              // its intrinsic height — a bare column wrapper would collapse it to zero height.
              <View style={{ width: DROP_CARD_WIDTH, flexDirection: 'row' }}>
                <ProductCard
                  product={item}
                  isFavorite={favoriteIds.includes(item.id)}
                  onPress={openProduct}
                  onToggleFavorite={(product) => toggle(product.id)}
                />
              </View>
            )}
          />
        </>
      )}
    </View>
  );
}

export default function ShopScreen() {
  // A stack of the nodes drilled into, so the menu stays inside the tab and keeps the tab
  // bar visible the way production's does.
  const [path, setPath] = useState<MenuNode[]>([]);
  const current = path[path.length - 1];
  const rows = current ? submenuRows(current) : SHOP_MENU;

  const goBack = useCallback(() => setPath((stack) => stack.slice(0, -1)), []);

  // Android's hardware back should climb the menu before leaving the tab.
  useEffect(() => {
    if (path.length === 0) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => subscription.remove();
  }, [goBack, path.length]);

  function open(node: MenuNode) {
    if (node.children?.length) {
      setPath((stack) => [...stack, node]);
      return;
    }
    if (node.handle) {
      router.push({ pathname: '/collection/[handle]', params: { handle: node.handle } });
    }
  }

  return (
    <View className="flex-1 bg-white">
      <AppHeader />

      {current && (
        <View className="flex-row items-center gap-[12px] border-b border-line px-[12px] py-[16px]">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            onPress={goBack}
            className="h-[36px] w-[36px] items-center justify-center active:opacity-60"
          >
            <Ionicons name="arrow-back" size={26} color={Colors.ink} />
          </Pressable>
          <Text className="flex-1 text-3xl font-sans-bold text-ink">{current.title}</Text>
        </View>
      )}

      <FlatList
        // Remounted per level so the list starts at the top instead of inheriting scroll.
        key={path.map((node) => node.title).join('/')}
        data={rows}
        keyExtractor={(node) => node.title}
        // Latest Drops + search show only at the top level; submenus get the title bar above.
        ListHeaderComponent={current ? null : <ShopHeader />}
        renderItem={({ item }) => (
          <MenuRow
            title={item.title}
            hasChildren={!!item.children?.length}
            onPress={() => open(item)}
          />
        )}
      />
    </View>
  );
}
