import {
  Bell,
  Heart,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Package,
  Phone,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppCard,
  AppScreen,
  AppText,
  ConfirmSheet,
  GradientView,
  ListRow,
  PressableScale,
} from '../../components/ui';
import { useUnreadUpdates } from '../../hooks/useUnreadUpdates';
import { useNavStore } from '../../navigation/useNavStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { useOrdersStore } from '../../stores/useOrdersStore';
import { useShopper } from '../../stores/useShopperStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { plural } from '../../utils/format';
import { isClosed } from '../../utils/orderStatus';

export function AccountScreen() {
  const { colors, tints, store, mode, toggleMode, refreshConfig, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const push = useNavStore((s) => s.push);
  const openTab = useNavStore((s) => s.openTab);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const orders = useOrdersStore((s) => s.orders);
  const loadOrders = useOrdersStore((s) => s.load);
  const wishlistCount = useShopper((s) => s.wishlist.length);
  const addressCount = useShopper((s) => s.addresses.length);
  const unread = useUnreadUpdates();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const openOrders = orders.filter((o) => !isClosed(o.status)).length;
  const initials = (user?.name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const shortcuts = [
    { label: 'Orders', value: orders.length, onPress: () => push({ name: 'orders' }) },
    { label: 'Wishlist', value: wishlistCount, onPress: () => openTab('wishlist') },
    { label: 'Addresses', value: addressCount, onPress: () => push({ name: 'addresses' }) },
  ];

  return (
    <AppScreen
      scroll
      padded={false}
      onRefresh={async () => {
        await Promise.all([refreshConfig(), loadOrders()]);
      }}
      contentContainerStyle={{ paddingBottom: spacing.xl }}
    >
      <GradientView
        from={tints.heroFrom}
        to={tints.heroTo}
        style={{
          paddingTop: insets.top + spacing.xl,
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.xxl + spacing.xl,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: radius.full,
              backgroundColor: 'rgba(255,255,255,0.18)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppText variant="h1" maxFontSizeMultiplier={1} style={{ color: '#FFFFFF' }}>
              {initials}
            </AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="h1" numberOfLines={1} style={{ color: '#FFFFFF' }}>
              {user?.name}
            </AppText>
            <AppText
              variant="bodySm"
              numberOfLines={1}
              style={{ color: 'rgba(255,255,255,0.84)' }}
            >
              {user?.email}
            </AppText>
          </View>
        </View>
      </GradientView>

      <View
        style={{ paddingHorizontal: spacing.lg, marginTop: -spacing.xxl - 4, gap: spacing.lg }}
      >
        <AppCard elevated padded={false} style={{ flexDirection: 'row' }}>
          {shortcuts.map(({ label, value, onPress }, i) => (
            <PressableScale
              key={label}
              onPress={onPress}
              accessibilityLabel={`${label}, ${value}`}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: spacing.lg,
                borderLeftWidth: i === 0 ? 0 : 1,
                borderLeftColor: colors.border,
              }}
            >
              <AppText variant="h1">{value}</AppText>
              <AppText variant="caption" tone="muted">
                {label}
              </AppText>
            </PressableScale>
          ))}
        </AppCard>

        <AppCard padded={false} style={{ overflow: 'hidden' }}>
          <ListRow
            icon={Package}
            title="Your orders"
            subtitle={
              openOrders > 0 ? `${plural(openOrders, 'order')} in progress` : 'Track and review'
            }
            onPress={() => push({ name: 'orders' })}
          />
          <ListRow
            icon={Heart}
            title="Wishlist"
            subtitle={wishlistCount > 0 ? plural(wishlistCount, 'saved item') : 'Nothing saved yet'}
            onPress={() => openTab('wishlist')}
          />
          <ListRow
            icon={Bell}
            title="Notifications"
            subtitle={unread > 0 ? `${unread} new` : 'Order updates and offers'}
            onPress={() => push({ name: 'notifications' })}
          />
          <ListRow
            icon={MapPin}
            title="Delivery addresses"
            subtitle={
              addressCount > 0
                ? plural(addressCount, 'saved address', 'saved addresses')
                : 'Add one for faster checkout'
            }
            onPress={() => push({ name: 'addresses' })}
            last
          />
        </AppCard>

        <AppCard padded={false} style={{ overflow: 'hidden' }}>
          <ListRow
            icon={Moon}
            title="Dark mode"
            checked={mode === 'dark'}
            onPress={toggleMode}
          />
          <ListRow
            icon={KeyRound}
            title="Change password"
            onPress={() => push({ name: 'changePassword' })}
            last
          />
        </AppCard>

        {store?.supportEmail || store?.supportPhone ? (
          <AppCard padded={false} style={{ overflow: 'hidden' }}>
            {store.supportEmail ? (
              <ListRow
                icon={Mail}
                title="Email support"
                subtitle={store.supportEmail}
                last={!store.supportPhone}
                onPress={() => {
                  Linking.openURL(`mailto:${store.supportEmail}`).catch(() =>
                    toast.info(`Email us at ${store.supportEmail}`),
                  );
                }}
              />
            ) : null}
            {store.supportPhone ? (
              <ListRow
                icon={Phone}
                title="Call support"
                subtitle={store.supportPhone}
                last
                onPress={() => {
                  Linking.openURL(`tel:${store.supportPhone}`).catch(() =>
                    toast.info(`Call us on ${store.supportPhone}`),
                  );
                }}
              />
            ) : null}
          </AppCard>
        ) : null}

        <AppCard padded={false} style={{ overflow: 'hidden' }}>
          <ListRow
            icon={LogOut}
            title="Sign out"
            tone="error"
            last
            onPress={() => setConfirmLogout(true)}
          />
        </AppCard>
      </View>

      <ConfirmSheet
        visible={confirmLogout}
        title="Sign out?"
        message="Your bag stays saved to your account. Your wishlist and addresses stay on this phone."
        confirmLabel="Sign out"
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => void logout()}
      />
    </AppScreen>
  );
}
