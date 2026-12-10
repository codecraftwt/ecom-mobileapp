import { Boxes, ClipboardList, LayoutDashboard, Settings } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { AppHeader, TabBar } from '../components/ui';
import { CatalogScreen } from '../screens/CatalogScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { OrdersScreen } from '../screens/OrdersScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { useAuthStore } from '../stores/useAuthStore';
import { useTheme } from '../theme/ThemeProvider';

type AdminTab = 'dashboard' | 'orders' | 'catalog' | 'settings';

export function AdminApp() {
  const { toggleMode } = useTheme();
  const roleName = useAuthStore((s) => s.user?.role.name);
  const [tab, setTab] = useState<AdminTab>('dashboard');

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab === 'dashboard') return false;
      setTab('dashboard');
      return true;
    });
    return () => sub.remove();
  }, [tab]);

  return (
    <View style={{ flex: 1 }}>
      <AppHeader subtitle={roleName} onToggleTheme={toggleMode} />
      <View style={{ flex: 1 }}>
        {tab === 'dashboard' && <DashboardScreen />}
        {tab === 'orders' && <OrdersScreen />}
        {tab === 'catalog' && <CatalogScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </View>
      <TabBar
        active={tab}
        onChange={setTab}
        items={[
          { key: 'dashboard', label: 'Home', icon: LayoutDashboard },
          { key: 'orders', label: 'Orders', icon: ClipboardList },
          { key: 'catalog', label: 'Catalog', icon: Boxes },
          { key: 'settings', label: 'Settings', icon: Settings },
        ]}
      />
    </View>
  );
}
