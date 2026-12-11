import {
  BellOff,
  type LucideIcon,
  Package,
  ShoppingCart,
  TriangleAlert,
  Users,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  AppBadge,
  AppCard,
  AppScreen,
  AppText,
  ErrorState,
  GradientView,
  SectionTitle,
  Skeleton,
} from '../components/ui';
import { ApiClientError, apiFetch } from '../services/api';
import { useAuthStore } from '../stores/useAuthStore';
import { useTheme } from '../theme/ThemeProvider';
import { StoreConfig } from '../types/platform';
import { formatDateTime, formatMoney, plural } from '../utils/format';

interface KpiData {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  totalCustomers: number;
  totalProducts: number;
  lowStockProducts: number;
}

interface TopProduct {
  sku: string;
  title: string;
  unitsSold: number;
  revenue: number;
}

interface NotificationItem {
  _id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt?: string;
}

type FeatureFlag = keyof StoreConfig['featureFlags'];

const FEATURE_LABELS: Record<FeatureFlag, string> = {
  reviews: 'Reviews',
  coupons: 'Coupons',
  inventoryAlerts: 'Stock alerts',
  codEnabled: 'Cash on delivery',
  stripeEnabled: 'Stripe',
  razorpayEnabled: 'Razorpay',
};

function KpiTile({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  color: string;
}) {
  const { spacing } = useTheme();
  return (
    <AppCard style={{ flexGrow: 1, flexBasis: '45%', gap: spacing.sm }}>
      <Icon size={20} color={color} strokeWidth={1.8} />
      <View>
        <AppText variant="h1">{value}</AppText>
        <AppText variant="caption" tone="muted">
          {label}
        </AppText>
      </View>
    </AppCard>
  );
}

export function DashboardScreen() {
  const { colors, tints, store, spacing, radius } = useTheme();
  const user = useAuthStore((s) => s.user);

  const [kpis, setKpis] = useState<KpiData | null>(null);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const loadAnalytics = useCallback(async () => {
    const [analytics, alerts] = await Promise.allSettled([
      apiFetch<{ success: boolean; data: { kpis: KpiData; topProducts: TopProduct[] } }>(
        '/analytics/overview',
      ),
      apiFetch<{ success: boolean; data: { items: NotificationItem[] } }>('/notifications'),
    ]);
    if (analytics.status === 'fulfilled') {
      setKpis(analytics.value.data.kpis);
      setTopProducts(analytics.value.data.topProducts);
    }
    if (alerts.status === 'fulfilled') setNotifications(alerts.value.data.items.slice(0, 5));

    // Roles without analytics:read get a 403 here and simply see no figures.
    const forbidden =
      analytics.status === 'rejected' &&
      analytics.reason instanceof ApiClientError &&
      analytics.reason.status === 403;
    setStatus(analytics.status === 'fulfilled' || forbidden ? 'ready' : 'error');
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  if (status === 'error' && !kpis) {
    return (
      <AppScreen>
        <ErrorState
          onRetry={() => {
            setStatus('loading');
            void loadAnalytics();
          }}
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen scroll onRefresh={loadAnalytics} contentContainerStyle={{ gap: spacing.md }}>
      <AppText variant="h1" accessibilityRole="header" style={{ marginBottom: spacing.xs }}>
        Hello, {user?.name || 'there'}
      </AppText>

      {status === 'loading' ? (
        <>
          <Skeleton height={136} style={{ borderRadius: radius.lg }} />
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Skeleton height={112} style={{ flex: 1, borderRadius: radius.lg }} />
            <Skeleton height={112} style={{ flex: 1, borderRadius: radius.lg }} />
          </View>
        </>
      ) : null}

      {kpis ? (
        <>
          <GradientView
            vertical
            from={tints.headerTop}
            to={tints.cream}
            style={{ borderRadius: radius.lg, padding: spacing.xl, gap: spacing.xs }}
          >
            <AppText variant="bodySm" weight="600" style={{ color: colors.text, opacity: 0.75 }}>
              Total revenue
            </AppText>
            <AppText
              variant="display"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ color: colors.text, fontSize: 34, lineHeight: 42 }}
            >
              {formatMoney(kpis.totalRevenue, store)}
            </AppText>
            <AppText variant="bodySm" style={{ color: colors.text, opacity: 0.75 }}>
              {formatMoney(kpis.averageOrderValue, store)} average order
            </AppText>
          </GradientView>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
            <KpiTile
              label="Orders"
              value={kpis.totalOrders}
              icon={ShoppingCart}
              color={colors.text}
            />
            <KpiTile
              label="Customers"
              value={kpis.totalCustomers}
              icon={Users}
              color={colors.warning}
            />
            <KpiTile
              label="Products"
              value={kpis.totalProducts}
              icon={Package}
              color={colors.success}
            />
            <KpiTile
              label="Low on stock"
              value={kpis.lowStockProducts}
              icon={TriangleAlert}
              color={colors.warning}
            />
          </View>
        </>
      ) : null}

      {topProducts.length > 0 ? (
        <AppCard style={{ gap: spacing.md }}>
          <SectionTitle>Best sellers</SectionTitle>
          {topProducts.map((p) => (
            <View
              key={p.sku}
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
            >
              <View style={{ flex: 1 }}>
                <AppText numberOfLines={1}>{p.title}</AppText>
                <AppText variant="caption" tone="muted">
                  {plural(p.unitsSold, 'unit')} sold
                </AppText>
              </View>
              <AppText weight="600">{formatMoney(p.revenue, store)}</AppText>
            </View>
          ))}
        </AppCard>
      ) : null}

      {status !== 'loading' ? (
        <AppCard style={{ gap: spacing.md }}>
          <SectionTitle>Recent alerts</SectionTitle>
          {notifications.length === 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <BellOff size={20} color={colors.textMuted} strokeWidth={1.6} />
              <AppText variant="bodySm" tone="muted">
                No alerts yet.
              </AppText>
            </View>
          ) : null}
          {notifications.map((n) => (
            <View key={n._id} style={{ flexDirection: 'row', gap: spacing.md }}>
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  marginTop: 7,
                  backgroundColor: n.isRead ? colors.border : colors.text,
                }}
              />
              <View style={{ flex: 1 }}>
                <AppText weight="600">{n.title}</AppText>
                <AppText variant="bodySm" tone="muted">
                  {n.body}
                </AppText>
                {n.createdAt ? (
                  <AppText variant="caption" tone="muted">
                    {formatDateTime(n.createdAt)}
                  </AppText>
                ) : null}
              </View>
            </View>
          ))}
        </AppCard>
      ) : null}

      {store?.featureFlags ? (
        <AppCard style={{ gap: spacing.md }}>
          <SectionTitle>Store features</SectionTitle>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {(Object.keys(FEATURE_LABELS) as FeatureFlag[]).map((flag) => {
              const enabled = store.featureFlags[flag];
              return (
                <AppBadge
                  key={flag}
                  label={`${FEATURE_LABELS[flag]} ${enabled ? 'on' : 'off'}`}
                  tone={enabled ? 'success' : 'neutral'}
                />
              );
            })}
          </View>
        </AppCard>
      ) : null}
    </AppScreen>
  );
}
