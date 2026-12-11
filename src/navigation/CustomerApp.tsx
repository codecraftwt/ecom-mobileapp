import { Heart, House, LayoutGrid, ShoppingBag, User } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { BackHandler, StatusBar, View } from 'react-native';
import { TabBar } from '../components/ui';
import { AccountScreen } from '../screens/customer/AccountScreen';
import { AddressesScreen } from '../screens/customer/AddressesScreen';
import { AddressFormScreen } from '../screens/customer/AddressFormScreen';
import { CartScreen } from '../screens/customer/CartScreen';
import { ChangePasswordScreen } from '../screens/customer/ChangePasswordScreen';
import { CheckoutScreen } from '../screens/customer/CheckoutScreen';
import { HomeScreen } from '../screens/customer/HomeScreen';
import { ListingScreen } from '../screens/customer/ListingScreen';
import { MyOrdersScreen } from '../screens/customer/MyOrdersScreen';
import { NotificationsScreen } from '../screens/customer/NotificationsScreen';
import { OrderDetailScreen } from '../screens/customer/OrderDetailScreen';
import { OrderSuccessScreen } from '../screens/customer/OrderSuccessScreen';
import { ProductDetailScreen } from '../screens/customer/ProductDetailScreen';
import { SearchScreen } from '../screens/customer/SearchScreen';
import { WishlistScreen } from '../screens/customer/WishlistScreen';
import { selectCartCount, useCartStore } from '../stores/useCartStore';
import { useCatalogStore } from '../stores/useCatalogStore';
import { useMessagesStore } from '../stores/useMessagesStore';
import { useOrdersStore } from '../stores/useOrdersStore';
import { useShopper, useShopperStore } from '../stores/useShopperStore';
import { useTheme } from '../theme/ThemeProvider';
import { StackHost } from './StackHost';
import { CustomerTab, Route, useNavStore } from './useNavStore';

const TAB_SCREENS: Record<CustomerTab, React.ReactElement> = {
  home: <HomeScreen />,
  shop: <ListingScreen title="Shop" />,
  wishlist: <WishlistScreen />,
  bag: <CartScreen />,
  account: <AccountScreen />,
};

/** Screens whose top edge follows the light or dark theme. */
const PLAIN_TOP_ROUTES: Array<Route['name']> = ['product', 'search', 'orderSuccess'];

function renderRoute(route: Route): React.ReactNode {
  const { pop } = useNavStore.getState();
  switch (route.name) {
    case 'search':
      return <SearchScreen initialQuery={route.initialQuery} />;
    case 'listing':
      return (
        <ListingScreen
          title={route.title}
          categoryId={route.categoryId}
          q={route.q}
          minDiscount={route.minDiscount}
          onBack={pop}
        />
      );
    case 'product':
      return <ProductDetailScreen product={route.product} />;
    case 'checkout':
      return <CheckoutScreen />;
    case 'orderSuccess':
      return <OrderSuccessScreen order={route.order} />;
    case 'orders':
      return <MyOrdersScreen />;
    case 'orderDetail':
      return <OrderDetailScreen order={route.order} />;
    case 'addresses':
      return <AddressesScreen />;
    case 'addressForm':
      return <AddressFormScreen addressId={route.addressId} />;
    case 'notifications':
      return <NotificationsScreen />;
    case 'changePassword':
      return <ChangePasswordScreen />;
  }
}

export function CustomerApp() {
  const { mode } = useTheme();
  const tab = useNavStore((s) => s.tab);
  const openTab = useNavStore((s) => s.openTab);
  const covered = useNavStore((s) => s.stack.some((e) => !e.closing));
  const cartCount = useCartStore(selectCartCount);
  const wishlistCount = useShopper((s) => s.wishlist.length);
  // Tabs mount on first visit and then stay, so each keeps its scroll position.
  const [visited, setVisited] = useState<CustomerTab[]>([tab]);

  useEffect(() => {
    setVisited((prev) => (prev.includes(tab) ? prev : [...prev, tab]));
  }, [tab]);

  useEffect(() => {
    void useCatalogStore.getState().load();
    void useCartStore.getState().load();
    void useOrdersStore.getState().load();
    void useMessagesStore.getState().load();
    void useShopperStore.getState().sync();
    const sub = BackHandler.addEventListener('hardwareBackPress', () =>
      useNavStore.getState().back(),
    );
    return () => sub.remove();
  }, []);

  const topRoute = useNavStore((s) => [...s.stack].reverse().find((e) => !e.closing)?.route.name);
  // Every other screen runs the brand gradient up under the clock.
  const lightClock = mode === 'dark' || !topRoute || !PLAIN_TOP_ROUTES.includes(topRoute);

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle={lightClock ? 'light-content' : 'dark-content'} />
      <View
        style={{ flex: 1 }}
        accessibilityElementsHidden={covered}
        importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
      >
        <View style={{ flex: 1 }}>
          {(Object.keys(TAB_SCREENS) as CustomerTab[])
            .filter((key) => key === tab || visited.includes(key))
            .map((key) => (
              <View key={key} style={{ flex: 1, display: key === tab ? 'flex' : 'none' }}>
                {TAB_SCREENS[key]}
              </View>
            ))}
        </View>
        <TabBar
          active={tab}
          onChange={openTab}
          items={[
            { key: 'home', label: 'Home', icon: House },
            { key: 'shop', label: 'Shop', icon: LayoutGrid },
            { key: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlistCount },
            { key: 'bag', label: 'Bag', icon: ShoppingBag, badge: cartCount },
            { key: 'account', label: 'Account', icon: User },
          ]}
        />
      </View>
      <StackHost renderRoute={renderRoute} />
    </View>
  );
}
