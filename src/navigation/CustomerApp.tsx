import {
  Heart,
  House,
  LayoutGrid,
  ShoppingBag,
  User,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, StatusBar, View } from 'react-native';
import { CartBar } from '../components/commerce';
import { TabBar } from '../components/ui';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { AccountScreen } from '../screens/customer/AccountScreen';
import { AddressesScreen } from '../screens/customer/AddressesScreen';
import { AddressFormScreen } from '../screens/customer/AddressFormScreen';
import { CartScreen } from '../screens/customer/CartScreen';
import { ChangePasswordScreen } from '../screens/customer/ChangePasswordScreen';
import { EditProfileScreen } from '../screens/customer/EditProfileScreen';
import { CheckoutScreen } from '../screens/customer/CheckoutScreen';
import { HelpCenterScreen } from '../screens/customer/HelpCenterScreen';
import { HomeScreen } from '../screens/customer/HomeScreen';
import { ListingScreen } from '../screens/customer/ListingScreen';
import { MyOrdersScreen } from '../screens/customer/MyOrdersScreen';
import { NotificationsScreen } from '../screens/customer/NotificationsScreen';
import { OrderDetailScreen } from '../screens/customer/OrderDetailScreen';
import { OrderSuccessScreen } from '../screens/customer/OrderSuccessScreen';
import { ProductDetailScreen } from '../screens/customer/ProductDetailScreen';
import { SearchScreen } from '../screens/customer/SearchScreen';
import { SupportFormScreen } from '../screens/customer/SupportFormScreen';
import { SupportTicketScreen } from '../screens/customer/SupportTicketScreen';
import { SupportTicketsScreen } from '../screens/customer/SupportTicketsScreen';
import { WishlistScreen } from '../screens/customer/WishlistScreen';
import { selectCartCount, useCartStore } from '../stores/useCartStore';
import { useCatalogStore } from '../stores/useCatalogStore';
import { useMessagesStore } from '../stores/useMessagesStore';
import { useOrdersStore } from '../stores/useOrdersStore';
import { useShopper, useShopperStore } from '../stores/useShopperStore';
import { useSupportStore } from '../stores/useSupportStore';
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
    case 'editProfile':
      return <EditProfileScreen />;
    case 'helpCenter':
      return <HelpCenterScreen />;
    case 'supportTickets':
      return <SupportTicketsScreen />;
    case 'supportForm':
      return <SupportFormScreen orderId={route.orderId} category={route.category} />;
    case 'supportTicket':
      return <SupportTicketScreen ticketId={route.ticketId} />;
  }
}

/** A tab's screen: hidden while another tab shows, then fades up softly when picked. */
function TabPane({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const shown = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    if (!active) {
      shown.setValue(0);
      return;
    }
    Animated.timing(shown, {
      toValue: 1,
      duration: reduced ? 0 : 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [active, reduced, shown]);

  return (
    <Animated.View
      style={{
        flex: 1,
        display: active ? 'flex' : 'none',
        opacity: shown,
        transform: [
          {
            translateY: shown.interpolate({
              inputRange: [0, 1],
              outputRange: [10, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

export function CustomerApp() {
  const { mode } = useTheme();
  const tab = useNavStore(s => s.tab);
  const openTab = useNavStore(s => s.openTab);
  const covered = useNavStore(s => s.stack.some(e => !e.closing));
  const cartCount = useCartStore(selectCartCount);
  const wishlistCount = useShopper(s => s.wishlist.length);
  // Tabs mount on first visit and then stay, so each keeps its scroll position.
  const [visited, setVisited] = useState<CustomerTab[]>([tab]);

  useEffect(() => {
    setVisited(prev => (prev.includes(tab) ? prev : [...prev, tab]));
  }, [tab]);

  useEffect(() => {
    void useCatalogStore.getState().load();
    void useCartStore.getState().load();
    void useOrdersStore.getState().load();
    void useMessagesStore.getState().load();
    void useSupportStore.getState().load();
    void useShopperStore.getState().sync();
    const sub = BackHandler.addEventListener('hardwareBackPress', () =>
      useNavStore.getState().back(),
    );
    return () => sub.remove();
  }, []);

  // Every screen has a light top now, so the clock is dark except in dark mode.
  const lightClock = mode === 'dark';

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
            .filter(key => key === tab || visited.includes(key))
            .map(key => (
              <TabPane key={key} active={key === tab}>
                {TAB_SCREENS[key]}
              </TabPane>
            ))}
          {/* Shopping tabs keep the bag one tap away. */}
          {tab === 'home' || tab === 'shop' || tab === 'wishlist' ? (
            <CartBar />
          ) : null}
        </View>
        <TabBar
          active={tab}
          onChange={openTab}
          items={[
            { key: 'home', label: 'Home', icon: House },
            { key: 'shop', label: 'Shop', icon: LayoutGrid },
            {
              key: 'wishlist',
              label: 'Wishlist',
              icon: Heart,
              badge: wishlistCount,
            },
            { key: 'bag', label: 'Bag', icon: ShoppingBag, badge: cartCount },
            { key: 'account', label: 'Account', icon: User },
          ]}
        />
      </View>
      <StackHost renderRoute={renderRoute} />
    </View>
  );
}
