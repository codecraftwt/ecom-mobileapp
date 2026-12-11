import { LogOut, Moon, RefreshCw } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { AppBadge, AppCard, AppScreen, AppText, ConfirmSheet, ListRow } from '../components/ui';
import { useAuthStore } from '../stores/useAuthStore';
import { toast } from '../stores/useToastStore';
import { useTheme } from '../theme/ThemeProvider';

export function SettingsScreen() {
  const { colors, mode, toggleMode, refreshConfig, spacing, radius } = useTheme();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <AppScreen scroll contentContainerStyle={{ gap: spacing.md }}>
      <AppCard style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: radius.full,
            backgroundColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText variant="h1" maxFontSizeMultiplier={1} style={{ color: '#1A1A1A' }}>
            {user?.name.trim()[0]?.toUpperCase()}
          </AppText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="h2" numberOfLines={1}>
            {user?.name}
          </AppText>
          <AppText variant="bodySm" tone="muted" numberOfLines={1}>
            {user?.email}
          </AppText>
          <View style={{ marginTop: spacing.xs }}>
            <AppBadge label={user?.role.name || 'Member'} tone="primary" />
          </View>
        </View>
      </AppCard>

      <AppCard padded={false} style={{ overflow: 'hidden' }}>
        <ListRow
          icon={Moon}
          title="Dark mode"
          checked={mode === 'dark'}
          onPress={toggleMode}
        />
        <ListRow
          icon={RefreshCw}
          title="Sync store settings"
          subtitle="Fetch the latest theme, logo and features"
          onPress={() => {
            // A failed sync keeps the cached settings without reporting it, so don't claim success.
            void refreshConfig().then(() => toast.info('Checked for new store settings'));
          }}
          last
        />
      </AppCard>

      <AppCard padded={false} style={{ overflow: 'hidden' }}>
        <ListRow
          icon={LogOut}
          title="Sign out"
          tone="error"
          onPress={() => setConfirmLogout(true)}
          last
        />
      </AppCard>

      <ConfirmSheet
        visible={confirmLogout}
        title="Sign out?"
        message="You'll need your email and password to get back in."
        confirmLabel="Sign out"
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => void logout()}
      />
    </AppScreen>
  );
}
