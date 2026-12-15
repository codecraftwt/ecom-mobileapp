import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import React from 'react';
import { Pressable, Switch, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { mix } from '../../utils/color';
import { AppText } from './AppText';

export function ListRow({
  icon: Icon,
  title,
  subtitle,
  tone = 'text',
  iconStyle = 'accent',
  iconColor,
  trailing,
  checked,
  last = false,
  onPress,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  tone?: 'text' | 'error';
  /** 'neutral' puts the icon on a quiet grey tile, for long settings lists. */
  iconStyle?: 'accent' | 'neutral';
  /** Gives the icon its own colour on a soft tile of the same hue. Wins over iconStyle. */
  iconColor?: string;
  trailing?: React.ReactNode;
  /** Makes the whole row an on/off switch; `onPress` flips it. */
  checked?: boolean;
  last?: boolean;
  onPress?: () => void;
}) {
  const { colors, tints, radius, spacing, mode } = useTheme();
  const tile =
    tone === 'error'
      ? { bg: tints.errorSoft, fg: colors.error }
      : iconColor
      ? {
          bg: mix(colors.surface, iconColor, mode === 'dark' ? 0.22 : 0.12),
          fg: iconColor,
        }
      : iconStyle === 'neutral'
      ? { bg: tints.sunken, fg: colors.text }
      : { bg: colors.accent, fg: '#1A1A1A' };
  const isSwitch = checked !== undefined;
  const showChevron = onPress && tone !== 'error' && !isSwitch;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={isSwitch ? 'switch' : onPress ? 'button' : undefined}
      accessibilityState={isSwitch ? { checked } : undefined}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingLeft: spacing.lg,
        backgroundColor: pressed ? tints.sunken : 'transparent',
      })}
    >
      {/* Icons sit on small brand-yellow tiles, the same as on the product page. */}
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: radius.sm,
          backgroundColor: tile.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={17} color={tile.fg} strokeWidth={1.9} />
      </View>
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          minHeight: 60,
          paddingVertical: spacing.md,
          paddingRight: spacing.lg,
          borderBottomWidth: last ? 0 : 1,
          borderBottomColor: colors.border,
        }}
      >
        <View style={{ flex: 1 }}>
          <AppText tone={tone}>{title}</AppText>
          {subtitle ? (
            <AppText
              variant="caption"
              tone="muted"
              numberOfLines={1}
              style={{ marginTop: 1 }}
            >
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {isSwitch ? (
          <View
            pointerEvents="none"
            importantForAccessibility="no-hide-descendants"
          >
            <Switch
              value={checked}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor="#FFFFFF"
            />
          </View>
        ) : null}
        {trailing ??
          (showChevron ? (
            <ChevronRight size={18} color={colors.textMuted} />
          ) : null)}
      </View>
    </Pressable>
  );
}
