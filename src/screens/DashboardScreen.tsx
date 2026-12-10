import {
  AlertTriangle,
  Bell,
  DollarSign,
  RefreshCw,
  ShoppingCart,
  Users,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, TouchableOpacity, View } from 'react-native';
import { AppBadge, AppCard, AppScreen, AppText } from '../components/ui';
import { apiFetch } from '../services/api';
import { useAuthStore } from '../stores/useAuthStore';
import { useTheme } from '../theme/ThemeProvider';

interface KpiData {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  totalCustomers: number;
  totalProducts: number;
  lowStockProducts: number;
}

interface NotificationItem {
  _id: string;
  title: string;
  body: string;
  isRead: boolean;
}

export function DashboardScreen() {
  const { colors, store, spacing, radius } = useTheme();
  const user = useAuthStore((s) => s.user);
  const currency = store?.currencySymbol || '$';

  const [kpis, setKpis] = useState<KpiData | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [analyticsRes, notifRes] = await Promise.all([
        apiFetch<{ success: boolean; data: { kpis: KpiData } }>('/analytics/overview'),
        apiFetch<{ success: boolean; data: { items: NotificationItem[] } }>('/notifications'),
      ]);
      setKpis(analyticsRes.data.kpis);
      setNotifications(notifRes.data.items.slice(0, 5));
    } catch {
      // ignore if user lacks analytics:read
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const flags = store?.featureFlags ? Object.entries(store.featureFlags) : [];

  return (
    <AppScreen scroll contentContainerStyle={{ gap: spacing.lg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <AppText variant="h1">Hello, {user?.name || 'Admin'}</AppText>
          <AppText variant="bodySm" tone="muted">
            {store?.name || 'Store'} · {user?.role.name}
          </AppText>
        </View>
        <TouchableOpacity
          onPress={() => void loadAnalytics()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}
        >
          <RefreshCw size={14} color={colors.primary} />
          <AppText variant="bodySm" tone="primary" weight="600">
            Refresh
          </AppText>
        </TouchableOpacity>
      </View>

      {loading && !kpis ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.lg }} />
      ) : kpis ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
          {[
            {
              label: 'Revenue',
              value: `${currency}${kpis.totalRevenue.toFixed(2)}`,
              tone: 'success' as const,
              iconColor: colors.success,
              Icon: DollarSign,
            },
            {
              label: 'Orders',
              value: String(kpis.totalOrders),
              tone: 'primary' as const,
              iconColor: colors.primary,
              Icon: ShoppingCart,
            },
            {
              label: 'Customers',
              value: String(kpis.totalCustomers),
              tone: 'text' as const,
              iconColor: colors.accent,
              Icon: Users,
            },
            {
              label: 'Low Stock',
              value: String(kpis.lowStockProducts),
              tone: 'warning' as const,
              iconColor: colors.warning,
              Icon: AlertTriangle,
            },
          ].map(({ label, value, tone, iconColor, Icon }) => (
            <AppCard key={label} style={{ width: '48%' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <AppText variant="caption" tone="muted">
                  {label}
                </AppText>
                <Icon size={16} color={iconColor} />
              </View>
              <AppText variant="h2" tone={tone} style={{ marginTop: spacing.xs }}>
                {value}
              </AppText>
            </AppCard>
          ))}
        </View>
      ) : null}

      <AppCard style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Bell size={16} color={colors.primary} />
          <AppText variant="h3">Recent Alerts</AppText>
        </View>
        {notifications.length === 0 ? (
          <AppText variant="bodySm" tone="muted">
            No recent notifications.
          </AppText>
        ) : (
          notifications.map((n) => (
            <View
              key={n._id}
              style={{
                borderRadius: radius.sm,
                padding: spacing.md,
                backgroundColor: colors.background,
              }}
            >
              <AppText variant="bodySm" weight="600">
                {n.title}
              </AppText>
              <AppText variant="caption" tone="muted" style={{ marginTop: 2 }}>
                {n.body}
              </AppText>
            </View>
          ))
        )}
      </AppCard>

      <AppCard style={{ gap: spacing.sm }}>
        <AppText variant="h3">Active Modules</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {flags.map(([key, enabled]) => (
            <AppBadge key={key} label={key} tone={enabled ? 'success' : 'neutral'} />
          ))}
        </View>
      </AppCard>
    </AppScreen>
  );
}
