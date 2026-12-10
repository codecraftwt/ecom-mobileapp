import { ShoppingBag } from 'lucide-react-native';
import React from 'react';
import { Image } from 'react-native';
import { resolveMediaUrl } from '../../services/api';
import { useTheme } from '../../theme/ThemeProvider';
import { GradientView } from './GradientView';

/** The store's uploaded logo, or a branded bag when there is none. */
export function BrandMark({ size = 36 }: { size?: number }) {
  const { theme, tints, mode } = useTheme();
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
    <GradientView
      from={tints.heroTo}
      to={tints.heroFrom}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ShoppingBag size={size * 0.5} color="#FFFFFF" strokeWidth={1.8} />
    </GradientView>
  );
}
