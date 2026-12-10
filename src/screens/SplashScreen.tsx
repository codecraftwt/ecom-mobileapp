import { Store } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Image, View } from 'react-native';
import { AppScreen, AppText } from '../components/ui';
import { resolveMediaUrl } from '../services/api';
import { useTheme } from '../theme/ThemeProvider';

export function SplashScreen() {
  const { colors, store, theme, mode, radius, spacing, shadows } = useTheme();

  const logoUrl =
    mode === 'dark'
      ? theme?.branding.logoDarkUrl || theme?.branding.logoLightUrl
      : theme?.branding.logoLightUrl;

  return (
    <AppScreen padded={false}>
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: spacing.xl,
          backgroundColor: colors.background,
        }}
      >
        {logoUrl ? (
          <Image
            source={{ uri: resolveMediaUrl(logoUrl) }}
            style={{ width: 88, height: 88, borderRadius: radius.lg, marginBottom: spacing.lg }}
            resizeMode="contain"
          />
        ) : (
          <View
            style={[
              {
                width: 88,
                height: 88,
                borderRadius: radius.lg,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: spacing.lg,
              },
              shadows.md,
            ]}
          >
            <Store size={40} color={colors.primaryForeground} />
          </View>
        )}

        <AppText variant="display" align="center">
          {store?.name || 'E-Commerce Store'}
        </AppText>

        <AppText
          variant="bodySm"
          tone="muted"
          align="center"
          style={{ marginTop: spacing.xs }}
        >
          {store?.tagline || 'Loading your experience...'}
        </AppText>

        <ActivityIndicator
          size="small"
          color={colors.primary}
          style={{ marginTop: spacing.xl }}
        />
      </View>
    </AppScreen>
  );
}
