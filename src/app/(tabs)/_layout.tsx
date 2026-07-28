import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { Colors } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

// Order and icons mirror the published Krush Kandy app's bottom bar:
// HOME · SHOP (search) · LIVE (tv) · CART · WAITLIST (bookmark).
const TABS: { name: string; title: string; icon: IconName; iconFocused: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline', iconFocused: 'home' },
  { name: 'shop', title: 'Shop', icon: 'search-outline', iconFocused: 'search' },
  { name: 'live', title: 'Live', icon: 'tv-outline', iconFocused: 'tv' },
  { name: 'cart', title: 'Cart', icon: 'cart-outline', iconFocused: 'cart' },
  { name: 'waitlist', title: 'Waitlist', icon: 'bookmark-outline', iconFocused: 'bookmark' },
];

// Screens that stay routable but are not in the bottom bar (the published app has neither).
const HIDDEN_TABS = ['clips', 'favorites'];

// Tab bar styling stays inline: react-navigation renders it outside the className tree.
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.brand,
        tabBarInactiveTintColor: Colors.icon,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopColor: Colors.line,
        },
      }}
    >
      {TABS.map(({ name, title, icon, iconFocused }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons name={focused ? iconFocused : icon} size={size} color={color} />
            ),
          }}
        />
      ))}
      {HIDDEN_TABS.map((name) => (
        <Tabs.Screen key={name} name={name} options={{ href: null }} />
      ))}
    </Tabs>
  );
}
