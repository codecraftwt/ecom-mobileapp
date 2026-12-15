import {
  Bell,
  ChevronRight,
  Headset,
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
import { Pressable, View } from 'react-native';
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
import {
  selectUnreadSupport,
  useSupportStore,
} from '../../stores/useSupportStore';
import { useTheme } from '../../theme/ThemeProvider';
import { mix } from '../../utils/color';
import { plural } from '../../utils/format';
import { isTicketActive } from '../../utils/support';

/** One hue per row, like system settings: quick to scan, and calm on the soft tiles. */
const ICON = {
  orders: '#2563EB',
  wishlist: '#E11D48',
  notifications: '#D97706',
  addresses: '#059669',
  profile: '#7C3AED',
  security: '#0891B2',
  theme: '#475569',
  help: '#DB2777',
};

/** Height of the brand band the profile card sits across. */
const BAND_OVERLAP = 64;

/** Small count pill at the end of a row, with the usual chevron after it. */
function RowPill({ label }: { label: string }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}
    >
      <View
        style={{
          backgroundColor: colors.accent,
          borderRadius: radius.full,
          paddingHorizontal: spacing.sm,
          paddingVertical: 2,
        }}
      >
        <AppText
          variant="caption"
          weight="700"
          maxFontSizeMultiplier={1.2}
          style={{ color: '#1A1A1A' }}
        >
          {label}
        </AppText>
      </View>
      <ChevronRight size={18} color={colors.textMuted} />
    </View>
  );
}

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
  const loadOrders = useOrdersStore(s => s.load);
  const wishlistCount = useShopper(s => s.wishlist.length);
  const addressCount = useShopper(s => s.addresses.length);
  const unread = useUnreadUpdates();
  const supportReplies = useSupportStore(selectUnreadSupport);
  const openRequests = useSupportStore(
    s => s.tickets.filter(t => isTicketActive(t.status)).length,
  );
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    loadProfile().catch(() => undefined);
  }, [loadProfile]);

  const missingDetails = [
    !profile?.phone && 'mobile number',
    !profile?.dateOfBirth && 'birthday',
  ].filter(Boolean) as string[];

  // Counted on the server, so it is right however many orders there are.
  const openOrders = useOrdersStore(s => s.counts.open);
  const initials = (user?.name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');

  // A touch deeper than the default page colour, so white cards clearly lift off it.
  const pageBg =
    mode === 'dark'
      ? colors.background
      : mix(colors.background, colors.text, 0.035);
  const card = [
    {
      overflow: 'hidden' as const,
      borderColor: mode === 'dark' ? colors.border : 'transparent',
    },
    shadows.sm,
  ];

  // Text on the ink card is white in both modes.
  const onHero = '#FFFFFF';
  const onHeroMuted = 'rgba(255,255,255,0.7)';

  const sectionLabel = (text: string) => (
    <AppText
      weight="700"
      tone="muted"
      accessibilityRole="header"
      style={{
        fontSize: 11,
        lineHeight: 15,
        letterSpacing: 0.8,
        marginLeft: spacing.xs,
        marginTop: spacing.sm,
      }}
    >
      {text.toUpperCase()}
    </AppText>
  );

  return (
    <AppScreen
      scroll
      padded={false}
      style={{ backgroundColor: pageBg }}
      onRefresh={async () => {
        await Promise.all([
          refreshConfig(),
          loadOrders(),
          useSupportStore.getState().load(),
          loadProfile().catch(() => undefined),
        ]);
      }}
      contentContainerStyle={{ paddingBottom: spacing.xxl }}
    >
      {/* Brand band behind the title; the profile card overlaps its lower edge. */}
      <GradientView
        vertical
        from={tints.headerTop}
        to={tints.headerBottom}
        style={{
          paddingTop: insets.top + spacing.lg,
          paddingHorizontal: spacing.lg + spacing.xs,
          paddingBottom: BAND_OVERLAP + spacing.lg,
        }}
      >
        <AppText variant="display" accessibilityRole="header">
          Account
        </AppText>
        <AppText variant="bodySm" tone="muted">
          {store?.name
            ? `Your ${store.name} profile`
            : 'Your profile and settings'}
        </AppText>
      </GradientView>

      <View
        style={{
          paddingHorizontal: spacing.lg,
          marginTop: -BAND_OVERLAP,
          gap: spacing.md,
        }}
      >
        {/* Profile card: who is signed in, and what they have with the store. */}
        <GradientView
          from={tints.heroTo}
          to={tints.heroFrom}
          style={[{ borderRadius: radius.lg }, shadows.md]}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              padding: spacing.lg,
            }}
          >
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: radius.full,
                backgroundColor: colors.accent,
                borderWidth: 3,
                borderColor: 'rgba(255,255,255,0.18)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText
                variant="h2"
                maxFontSizeMultiplier={1}
                style={{ color: '#1A1A1A' }}
              >
                {initials}
              </AppText>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="h2" numberOfLines={1} style={{ color: onHero }}>
                {user?.name}
              </AppText>
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
              >
                <Mail size={12} color={onHeroMuted} />
                <AppText
                  variant="caption"
                  numberOfLines={1}
                  style={{ color: onHeroMuted, flexShrink: 1 }}
                >
                  {user?.email}
                </AppText>
              </View>
              <Pressable
                onPress={() => push({ name: 'editProfile' })}
                accessibilityRole="button"
                accessibilityLabel={
                  profile?.phone ? 'Edit mobile number' : 'Add mobile number'
                }
                hitSlop={6}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
              >
                <Phone
                  size={12}
                  color={profile?.phone ? onHeroMuted : colors.accent}
                />
                <AppText
                  variant="caption"
                  numberOfLines={1}
                  weight={profile?.phone ? undefined : '600'}
                  style={{
                    color: profile?.phone ? onHeroMuted : colors.accent,
                  }}
                >
                  {profile?.phone || 'Add mobile number'}
                </AppText>
              </Pressable>
            </View>
            <PressableScale
              onPress={() => push({ name: 'editProfile' })}
              accessibilityRole="button"
              accessibilityLabel="Edit profile"
              hitSlop={8}
              style={{
                alignSelf: 'flex-start',
                height: 30,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                paddingHorizontal: spacing.md,
                borderRadius: radius.full,
                backgroundColor: 'rgba(255,255,255,0.14)',
              }}
            >
              <Pencil size={12} color={onHero} />
              <AppText
                variant="caption"
                weight="600"
                maxFontSizeMultiplier={1.2}
                style={{ color: onHero }}
              >
                Edit
              </AppText>
            </PressableScale>
          </View>
        </GradientView>

        {missingDetails.length > 0 ? (
          <Pressable
            onPress={() => push({ name: 'editProfile' })}
            accessibilityRole="button"
            accessibilityLabel={`Complete your profile. Add your ${missingDetails.join(
              ' and ',
            )}`}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              padding: spacing.md,
              borderRadius: radius.lg,
              backgroundColor: tints.cream,
              borderWidth: 1,
              borderColor: colors.accent,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <UserRound size={18} color={colors.text} />
            <View style={{ flex: 1 }}>
              <AppText variant="bodySm" weight="600">
                Complete your profile
              </AppText>
              <AppText variant="caption" tone="muted">
                Add your {missingDetails.join(' and ')} for faster checkout
              </AppText>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}

        {sectionLabel('My shopping')}
        <AppCard padded={false} style={card}>
          <ListRow
            icon={Package}
            iconColor={ICON.orders}
            title="Your orders"
            subtitle={
              openOrders > 0
                ? 'Track deliveries and returns'
                : 'Track and review'
            }
            trailing={
              openOrders > 0 ? (
                <RowPill label={`${openOrders} active`} />
              ) : undefined
            }
            onPress={() => push({ name: 'orders' })}
          />
          <ListRow
            icon={Heart}
            iconColor={ICON.wishlist}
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
            iconColor={ICON.notifications}
            title="Notifications"
            subtitle="Order updates and offers"
            trailing={
              unread > 0 ? <RowPill label={`${unread} new`} /> : undefined
            }
            onPress={() => push({ name: 'notifications' })}
          />
          <ListRow
            icon={MapPin}
            iconColor={ICON.addresses}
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

        {sectionLabel('Preferences')}
        <AppCard padded={false} style={card}>
          <ListRow
            icon={UserRound}
            iconColor={ICON.profile}
            title="Personal details"
            subtitle="Name, mobile number, birthday"
            onPress={() => push({ name: 'editProfile' })}
          />
          <ListRow
            icon={KeyRound}
            iconColor={ICON.security}
            title="Password and security"
            subtitle="Change your password"
            onPress={() => push({ name: 'changePassword' })}
          />
          <ListRow
            icon={Moon}
            iconColor={ICON.theme}
            title="Dark mode"
            checked={mode === 'dark'}
            onPress={toggleMode}
            last
          />
        </AppCard>

        {sectionLabel('Support')}
        <AppCard padded={false} style={card}>
          <ListRow
            icon={Headset}
            iconColor={ICON.help}
            title="Help center"
            subtitle={
              openRequests > 0
                ? plural(openRequests, 'open request')
                : 'FAQs and contact support'
            }
            trailing={
              supportReplies > 0 ? (
                <RowPill
                  label={`${supportReplies} ${
                    supportReplies === 1 ? 'reply' : 'replies'
                  }`}
                />
              ) : undefined
            }
            onPress={() => push({ name: 'helpCenter' })}
            last
          />
        </AppCard>

        <AppCard padded={false} style={[...card, { marginTop: spacing.sm }]}>
          <ListRow
            icon={LogOut}
            tone="error"
            title="Sign out"
            onPress={() => setConfirmLogout(true)}
            last
          />
        </AppCard>

        {store?.name ? (
          <View style={{ alignItems: 'center', gap: 2, marginTop: spacing.sm }}>
            <AppText variant="caption" weight="600" tone="muted">
              {store.name}
            </AppText>
            {store.tagline ? (
              <AppText variant="caption" tone="muted">
                {store.tagline}
              </AppText>
            ) : null}
          </View>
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
