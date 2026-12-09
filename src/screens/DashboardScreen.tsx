import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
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
  const { colors, store } = useTheme();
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
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.heading, { color: colors.text }]}>
            Hello, {user?.name || 'Admin'}
          </Text>
          <Text style={[styles.subheading, { color: colors.textMuted }]}>
            {store?.name || 'Store'} · {user?.role.name}
          </Text>
        </View>
        <TouchableOpacity onPress={() => void loadAnalytics()}>
          <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 13 }}>
            Refresh
          </Text>
        </TouchableOpacity>
      </View>

      {loading && !kpis ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
      ) : kpis ? (
        <View style={styles.kpiGrid}>
          <View
            style={[
              styles.kpiCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Revenue</Text>
            <Text style={[styles.kpiValue, { color: colors.success }]}>
              {currency}
              {kpis.totalRevenue.toFixed(2)}
            </Text>
          </View>

          <View
            style={[
              styles.kpiCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Orders</Text>
            <Text style={[styles.kpiValue, { color: colors.primary }]}>
              {kpis.totalOrders}
            </Text>
          </View>

          <View
            style={[
              styles.kpiCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Customers</Text>
            <Text style={[styles.kpiValue, { color: colors.text }]}>
              {kpis.totalCustomers}
            </Text>
          </View>

          <View
            style={[
              styles.kpiCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Low Stock</Text>
            <Text style={[styles.kpiValue, { color: colors.warning }]}>
              {kpis.lowStockProducts}
            </Text>
          </View>
        </View>
      ) : null}

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: colors.text }]}>Recent Alerts</Text>
        {notifications.length === 0 ? (
          <Text style={{ color: colors.textMuted, marginTop: 6, fontSize: 13 }}>
            No recent notifications.
          </Text>
        ) : (
          <View style={{ gap: 8, marginTop: 8 }}>
            {notifications.map((n) => (
              <View
                key={n._id}
                style={{
                  borderRadius: 8,
                  padding: 10,
                  backgroundColor: colors.background,
                }}
              >
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 13 }}>
                  {n.title}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
                  {n.body}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: colors.text }]}>Active Modules</Text>
        <View style={styles.badgeRow}>
          {flags.map(([key, enabled]) => (
            <View
              key={key}
              style={[
                styles.badge,
                {
                  borderColor: enabled ? colors.success : colors.border,
                  backgroundColor: colors.background,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: enabled ? colors.success : colors.textMuted,
                }}
              >
                {key}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontSize: 22, fontWeight: '700' },
  subheading: { fontSize: 14, marginTop: 2 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', borderRadius: 12, borderWidth: 1, padding: 14 },
  kpiValue: { fontSize: 20, fontWeight: '700', marginTop: 6 },
  card: { borderRadius: 12, borderWidth: 1, padding: 16 },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  badge: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});
