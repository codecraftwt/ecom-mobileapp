import { LogOut, Moon, RefreshCw, Sun, UserCheck } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { AppBadge, AppButton, AppCard, AppScreen, AppText } from '../components/ui';
import { useAuthStore } from '../stores/useAuthStore';
import { useTheme } from '../theme/ThemeProvider';

export function SettingsScreen() {
  const { mode, toggleMode, refreshConfig, spacing } = useTheme();
  const { user, logout } = useAuthStore();

  return (
    <AppScreen scroll contentContainerStyle={{ gap: spacing.md }}>
      <AppCard style={{ gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <UserCheck size={16} />
          <AppText variant="h3">Account</AppText>
        </View>
        <AppText variant="body" weight="600" style={{ marginTop: spacing.xs }}>
          {user?.name}
        </AppText>
        <AppText variant="bodySm" tone="muted">
          {user?.email}
        </AppText>
        <View style={{ marginTop: spacing.xs }}>
          <AppBadge label={user?.role.name || 'Member'} tone="primary" />
        </View>
      </AppCard>

      <AppButton
        label={`Appearance: ${mode === 'light' ? 'Light Mode' : 'Dark Mode'}`}
        icon={mode === 'light' ? Moon : Sun}
        variant="outline"
        onPress={toggleMode}
        fullWidth
      />

      <AppButton
        label="Sync Store Theme & Config"
        icon={RefreshCw}
        variant="outline"
        onPress={() => void refreshConfig()}
        fullWidth
      />

      <AppButton
        label="Sign Out"
        icon={LogOut}
        variant="danger"
        onPress={() => void logout()}
        fullWidth
      />
    </AppScreen>
  );
}
