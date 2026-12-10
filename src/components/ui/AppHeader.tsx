import { Moon, Store, Sun } from 'lucide-react-native';
import React from 'react';
import { Image, TouchableOpacity, View } from 'react-native';
import { resolveMediaUrl } from '../../services/api';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

export function AppHeader({
  subtitle,
  onToggleTheme,
}: {
  subtitle?: string;
  onToggleTheme?: () => void;
}) {
  const { colors, store, theme, mode, radius, spacing } = useTheme();

  const logoUrl =
    mode === 'dark'
      ? theme?.branding.logoDarkUrl || theme?.branding.logoLightUrl
      : theme?.branding.logoLightUrl;

  return (
    <View
      style={{
        minHeight: 58,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 }}>
        {logoUrl ? (
          <Image
            source={{ uri: resolveMediaUrl(logoUrl) }}
            style={{ width: 34, height: 34, borderRadius: radius.sm }}
            resizeMode="contain"
          />
        ) : (
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: radius.sm,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Store size={18} color={colors.primaryForeground} />
          </View>
        )}

        <View style={{ flex: 1 }}>
          <AppText variant="h3" numberOfLines={1}>
            {store?.name || 'Store'}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
      </View>

      {onToggleTheme ? (
        <TouchableOpacity
          onPress={onToggleTheme}
          style={{
            width: 36,
            height: 36,
            borderRadius: radius.sm,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {mode === 'light' ? (
            <Moon size={16} color={colors.text} />
          ) : (
            <Sun size={16} color={colors.text} />
          )}
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
