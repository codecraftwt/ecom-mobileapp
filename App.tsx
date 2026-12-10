import {
  Boxes,
  ClipboardList,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingBag,
  ShoppingCart,
  User,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { StatusBar, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader, AppText } from './src/components/ui';
import { CatalogScreen } from './src/screens/CatalogScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { CartScreen } from './src/screens/customer/CartScreen';
import { MyOrdersScreen } from './src/screens/customer/MyOrdersScreen';
import { ProductDetailScreen } from './src/screens/customer/ProductDetailScreen';
import { ShopScreen } from './src/screens/customer/ShopScreen';
import { useAuthStore } from './src/stores/useAuthStore';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import { Product } from './src/types/platform';

type AdminTab = 'dashboard' | 'orders' | 'catalog' | 'settings';
type CustomerTab = 'shop' | 'cart' | 'myOrders' | 'account';

function AppShell() {
  const { colors, mode, isLoaded, toggleMode } = useTheme();
  const user = useAuthStore((s) => s.user);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const [adminTab, setAdminTab] = useState<AdminTab>('dashboard');
  const [customerTab, setCustomerTab] = useState<CustomerTab>('shop');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const isCustomer = user?.role.slug === 'customer';

  if (!isLoaded || !hasHydrated) {
    return <SplashScreen />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />

      {!user ? (
        <LoginScreen />
      ) : isCustomer && selectedProduct ? (
        <ProductDetailScreen
          product={selectedProduct}
          onBack={() => setSelectedProduct(null)}
          onAddedToCart={() => setSelectedProduct(null)}
        />
      ) : (
        <View style={{ flex: 1 }}>
          <AppHeader
            subtitle={isCustomer ? 'Customer Storefront' : `${user.role.name} Portal`}
            onToggleTheme={toggleMode}
          />

          {isCustomer ? (
            <>
              <View style={{ flex: 1 }}>
                {customerTab === 'shop' && (
                  <ShopScreen onSelectProduct={(p) => setSelectedProduct(p)} />
                )}
                {customerTab === 'cart' && (
                  <CartScreen onOrderPlaced={() => setCustomerTab('myOrders')} />
                )}
                {customerTab === 'myOrders' && <MyOrdersScreen />}
                {customerTab === 'account' && <SettingsScreen />}
              </View>

              <View
                style={{
                  height: 64,
                  backgroundColor: colors.surface,
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                  flexDirection: 'row',
                }}
              >
                {(
                  [
                    { key: 'shop', label: 'Shop', Icon: ShoppingBag },
                    { key: 'cart', label: 'Cart', Icon: ShoppingCart },
                    { key: 'myOrders', label: 'Orders', Icon: Package },
                    { key: 'account', label: 'Account', Icon: User },
                  ] as const
                ).map(({ key, label, Icon }) => {
                  const active = customerTab === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() => setCustomerTab(key)}
                      style={{
                        flex: 1,
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 3,
                      }}
                    >
                      <Icon size={19} color={active ? colors.primary : colors.textMuted} />
                      <AppText
                        variant="caption"
                        weight={active ? '700' : '500'}
                        tone={active ? 'primary' : 'muted'}
                      >
                        {label}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : (
            <>
              <View style={{ flex: 1 }}>
                {adminTab === 'dashboard' && <DashboardScreen />}
                {adminTab === 'orders' && <OrdersScreen />}
                {adminTab === 'catalog' && <CatalogScreen />}
                {adminTab === 'settings' && <SettingsScreen />}
              </View>

              <View
                style={{
                  height: 64,
                  backgroundColor: colors.surface,
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                  flexDirection: 'row',
                }}
              >
                {(
                  [
                    { key: 'dashboard', label: 'Home', Icon: LayoutDashboard },
                    { key: 'orders', label: 'Orders', Icon: ClipboardList },
                    { key: 'catalog', label: 'Catalog', Icon: Boxes },
                    { key: 'settings', label: 'Settings', Icon: Settings },
                  ] as const
                ).map(({ key, label, Icon }) => {
                  const active = adminTab === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() => setAdminTab(key)}
                      style={{
                        flex: 1,
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 3,
                      }}
                    >
                      <Icon size={19} color={active ? colors.primary : colors.textMuted} />
                      <AppText
                        variant="caption"
                        weight={active ? '700' : '500'}
                        tone={active ? 'primary' : 'muted'}
                      >
                        {label}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

export function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppShell />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
