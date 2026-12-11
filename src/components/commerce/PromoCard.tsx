import { ArrowRight, type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText, PressableScale } from '../ui';

/** Full-width coloured card that leads to another part of the app. */
export function PromoCard({
  icon: Icon,
  title,
  message,
  onPress,
}: {
  icon: LucideIcon;
  title: string;
  message: string;
  onPress: () => void;
}) {
  const { colors, tints, radius, spacing } = useTheme();
  return (
    <PressableScale onPress={onPress} scaleTo={0.985} accessibilityLabel={`${title}. ${message}`}>
      <View
        style={{
          backgroundColor: tints.cream,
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
            borderRadius: radius.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.accent,
          }}
        >
          <Icon size={24} color="#1A1A1A" strokeWidth={1.9} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="h3">{title}</AppText>
          <AppText variant="bodySm" tone="muted">
            {message}
          </AppText>
        </View>
        <ArrowRight size={20} color={colors.text} />
      </View>
    </PressableScale>
  );
}
