import { ArrowRight, type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText, GradientView, PressableScale } from '../ui';

/** Full-width coloured card that leads to another part of the app. */
export function PromoCard({
  icon: Icon,
  title,
  message,
  gradient,
  onPress,
}: {
  icon: LucideIcon;
  title: string;
  message: string;
  gradient: { from: string; to: string };
  onPress: () => void;
}) {
  const { radius, spacing } = useTheme();
  return (
    <PressableScale onPress={onPress} scaleTo={0.985} accessibilityLabel={`${title}. ${message}`}>
      <GradientView
        from={gradient.from}
        to={gradient.to}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.lg,
          padding: spacing.lg,
          borderRadius: radius.lg,
        }}
      >
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 18,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255,255,255,0.18)',
          }}
        >
          <Icon size={26} color="#FFFFFF" strokeWidth={1.8} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="h3" style={{ color: '#FFFFFF' }}>
            {title}
          </AppText>
          <AppText variant="bodySm" style={{ color: 'rgba(255,255,255,0.88)' }}>
            {message}
          </AppText>
        </View>
        <ArrowRight size={20} color="#FFFFFF" />
      </GradientView>
    </PressableScale>
  );
}
