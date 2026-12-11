import { ShoppingBag } from 'lucide-react-native';
import React from 'react';
import { Image, View } from 'react-native';
import { resolveMediaUrl } from '../../services/api';
import { useTheme } from '../../theme/ThemeProvider';

/** The store's uploaded logo, or a branded bag when there is none. */
export function BrandMark({ size = 36 }: { size?: number }) {
  const { theme, colors, mode } = useTheme();
  const logoUrl =
    mode === 'dark'
      ? theme?.branding.logoDarkUrl || theme?.branding.logoLightUrl
      : theme?.branding.logoLightUrl;

  if (logoUrl) {
    return (
      <Image
        source={{ uri: resolveMediaUrl(logoUrl) }}
        style={{ width: size, height: size, borderRadius: size * 0.28 }}
        resizeMode="contain"
      />
    );
  }

  return (
    <View
      style={{
        backgroundColor: colors.accent,
        width: size,
        height: size,
        borderRadius: size * 0.28,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ShoppingBag size={size * 0.5} color="#1A1A1A" strokeWidth={2} />
    </View>
  );
}
