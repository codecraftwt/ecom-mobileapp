import {
  Bell,
  Heart,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Package,
  Pencil,
  Phone,
  UserRound,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppButton,
  AppCard,
  AppScreen,
  AppText,
  ConfirmSheet,
  GradientView,
  IconTile,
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
  const {
    colors,
    tints,
    store,
    mode,
    toggleMode,
    refreshConfig,
    spacing,
    radius,
    shadows,
  } = useTheme();
  const insets = useSafeAreaInsets();
  const push = useNavStore(s => s.push);
  const openTab = useNavStore(s => s.openTab);
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);
  const profile = useAuthStore(s => s.profile);
  const loadProfile = useAuthStore(s => s.loadProfile);
  const orders = useOrdersStore(s => s.orders);
  const loadOrders = useOrdersStore(s => s.load);
  const wishlistCount = useShopper(s => s.wishlist.length);
  const addressCount = useShopper(s => s.addresses.length);
  const unread = useUnreadUpdates();
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    loadProfile().catch(() => undefined);
  }, [loadProfile]);

  const missingDetails = [
    !profile?.phone && 'mobile number',
    !profile?.dateOfBirth && 'birthday',
  ].filter(Boolean) as string[];

  const openOrders = orders.filter(o => !isClosed(o.status)).length;
  const initials = (user?.name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');

  const shortcuts = [
    {
      label: 'Orders',
      value: orders.length,
      icon: Package,
      onPress: () => push({ name: 'orders' }),
    },
    {
      label: 'Wishlist',
      value: wishlistCount,
      icon: Heart,
      onPress: () => openTab('wishlist'),
    },
    {
      label: 'Addresses',
      value: addressCount,
      icon: MapPin,
      onPress: () => push({ name: 'addresses' }),
    },
  ];

  /** Small caps label above each group of rows. */
  const groupLabel = (text: string) => (
    <AppText
      weight="700"
      tone="muted"
      style={{
        fontSize: 11,
        lineHeight: 15,
        letterSpacing: 1,
        marginLeft: spacing.xs,
      }}
    >
      {text.toUpperCase()}
    </AppText>
  );

  return (
    <AppScreen
      scroll
      padded={false}
      onRefresh={async () => {
        await Promise.all([
          refreshConfig(),
          loadOrders(),
          loadProfile().catch(() => undefined),
        ]);
      }}
      contentContainerStyle={{ paddingBottom: spacing.xxl }}
    >
      <GradientView
        vertical
        from={tints.headerTop}
        to={tints.headerBottom}
        style={{
          paddingTop: insets.top + spacing.xl,
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.xxl + spacing.xl,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.lg,
          }}
        >
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: radius.full,
              backgroundColor: '#1A1A1A',
              borderWidth: 3,
              borderColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppText
              variant="h1"
              maxFontSizeMultiplier={1}
              style={{ color: '#FFFFFF' }}
            >
              {initials}
            </AppText>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="h1" numberOfLines={1}>
              {user?.name}
            </AppText>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Mail size={13} color={colors.textMuted} />
              <AppText
                variant="bodySm"
                numberOfLines={1}
                tone="muted"
                style={{ flexShrink: 1 }}
              >
                {user?.email}
              </AppText>
            </View>
            <PressableScale
              onPress={() => push({ name: 'editProfile' })}
              accessibilityRole="button"
              accessibilityLabel={
                profile?.phone ? 'Edit mobile number' : 'Add mobile number'
              }
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Phone
                size={13}
                color={profile?.phone ? colors.textMuted : colors.primary}
              />
              <AppText
                variant="bodySm"
                numberOfLines={1}
                tone={profile?.phone ? 'muted' : undefined}
                weight={profile?.phone ? undefined : '600'}
                style={profile?.phone ? undefined : { color: colors.primary }}
              >
                {profile?.phone || 'Add mobile number'}
              </AppText>
            </PressableScale>
          </View>
          <PressableScale
            onPress={() => push({ name: 'editProfile' })}
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            hitSlop={8}
            style={{
              width: 38,
              height: 38,
              borderRadius: radius.full,
              backgroundColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              alignSelf: 'flex-start',
            }}
          >
            <Pencil size={16} color={colors.text} />
          </PressableScale>
        </View>
      </GradientView>

      <View
        style={{
          paddingHorizontal: spacing.lg,
          marginTop: -spacing.xxl - 4,
          gap: spacing.md,
        }}
      >
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {shortcuts.map(({ label, value, icon, onPress }) => (
            <PressableScale
              key={label}
              onPress={onPress}
              accessibilityLabel={`${label}, ${value}`}
              style={[
                {
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor:
                    mode === 'dark' ? colors.border : 'rgba(0,0,0,0.06)',
                  padding: spacing.md,
                  gap: spacing.sm,
                },
                shadows.sm,
              ]}
            >
              <IconTile icon={icon} size={32} />
              <View>
                <AppText variant="h1" style={{ lineHeight: 28 }}>
                  {value}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {label}
                </AppText>
              </View>
            </PressableScale>
          ))}
        </View>

        {groupLabel('My shopping')}
        <AppCard padded={false} style={{ overflow: 'hidden' }}>
          <ListRow
            icon={Package}
            title="Your orders"
            subtitle={
              openOrders > 0
                ? `${plural(openOrders, 'order')} in progress`
                : 'Track and review'
            }
            onPress={() => push({ name: 'orders' })}
          />
          <ListRow
            icon={Heart}
            title="Wishlist"
            subtitle={
              wishlistCount > 0
                ? plural(wishlistCount, 'saved item')
                : 'Nothing saved yet'
            }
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

        {groupLabel('Settings')}
        <AppCard padded={false} style={{ overflow: 'hidden' }}>
          <ListRow
            icon={UserRound}
            title="Edit profile"
            subtitle={
              missingDetails.length > 0
                ? `Add your ${missingDetails.join(' and ')}`
                : 'Name, mobile number, birthday'
            }
            onPress={() => push({ name: 'editProfile' })}
          />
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
          <>
            {groupLabel('Help & support')}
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
          </>
        ) : null}

        <AppButton
          label="Sign out"
          icon={LogOut}
          variant="danger"
          size="lg"
          fullWidth
          onPress={() => setConfirmLogout(true)}
          style={{ marginTop: spacing.sm }}
        />
        {store?.name ? (
          <AppText variant="caption" tone="muted" align="center">
            {store.name}
          </AppText>
        ) : null}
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
