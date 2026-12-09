import React, { useState } from 'react';
import {
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CatalogScreen } from './src/screens/CatalogScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { CartScreen } from './src/screens/customer/CartScreen';
import { MyOrdersScreen } from './src/screens/customer/MyOrdersScreen';
import { ShopScreen } from './src/screens/customer/ShopScreen';
import { resolveMediaUrl } from './src/services/api';
import { useAuthStore } from './src/stores/useAuthStore';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';

type AdminTab = 'dashboard' | 'orders' | 'catalog' | 'settings';
type CustomerTab = 'shop' | 'cart' | 'myOrders' | 'account';

function AppShell() {
  const { colors, mode, store, theme } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [adminTab, setAdminTab] = useState<AdminTab>('dashboard');
  const [customerTab, setCustomerTab] = useState<CustomerTab>('shop');

  const isCustomer = user?.role.slug === 'customer';

  const logoUrl =
    mode === 'dark'
      ? theme?.branding.logoDarkUrl || theme?.branding.logoLightUrl
      : theme?.branding.logoLightUrl;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />

      {!user ? (
        <LoginScreen />
      ) : (
        <View style={styles.flex}>
          <View
            style={[
              styles.header,
              { backgroundColor: colors.surface, borderBottomColor: colors.border },
            ]}
          >
            <View style={styles.brandRow}>
              {logoUrl ? (
                <Image
                  source={{ uri: resolveMediaUrl(logoUrl) }}
                  style={styles.headerLogo}
                  resizeMode="contain"
                />
              ) : null}
              <Text style={[styles.headerTitle, { color: colors.text }]}>
                {store?.name || (isCustomer ? 'Shop' : 'Admin')}
              </Text>
            </View>
          </View>

          {isCustomer ? (
            <>
              <View style={styles.flex}>
                {customerTab === 'shop' && <ShopScreen />}
                {customerTab === 'cart' && (
                  <CartScreen onOrderPlaced={() => setCustomerTab('myOrders')} />
                )}
                {customerTab === 'myOrders' && <MyOrdersScreen />}
                {customerTab === 'account' && <SettingsScreen />}
              </View>

              <View
                style={[
                  styles.tabBar,
                  { backgroundColor: colors.surface, borderTopColor: colors.border },
                ]}
              >
                {(
                  [
                    { key: 'shop', label: 'Shop' },
                    { key: 'cart', label: 'Cart' },
                    { key: 'myOrders', label: 'My Orders' },
                    { key: 'account', label: 'Account' },
                  ] as const
                ).map(({ key, label }) => {
                  const active = customerTab === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() => setCustomerTab(key)}
                      style={styles.tabItem}
                    >
                      <Text
                        style={{
                          color: active ? colors.primary : colors.textMuted,
                          fontWeight: active ? '700' : '500',
                        }}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : (
            <>
              <View style={styles.flex}>
                {adminTab === 'dashboard' && <DashboardScreen />}
                {adminTab === 'orders' && <OrdersScreen />}
                {adminTab === 'catalog' && <CatalogScreen />}
                {adminTab === 'settings' && <SettingsScreen />}
              </View>

              <View
                style={[
                  styles.tabBar,
                  { backgroundColor: colors.surface, borderTopColor: colors.border },
                ]}
              >
                {(['dashboard', 'orders', 'catalog', 'settings'] as const).map((key) => {
                  const active = adminTab === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() => setAdminTab(key)}
                      style={styles.tabItem}
                    >
                      <Text
                        style={{
                          color: active ? colors.primary : colors.textMuted,
                          fontWeight: active ? '700' : '500',
                          textTransform: 'capitalize',
                        }}
                      >
                        {key}
                      </Text>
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

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    height: 54,
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerLogo: {
    width: 28,
    height: 28,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  tabBar: {
    height: 56,
    borderTopWidth: 1,
    flexDirection: 'row',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default App;
