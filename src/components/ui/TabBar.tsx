import { type LucideIcon } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { Fill } from './Fill';
import { CountBadge } from './CountBadge';

export interface TabItem<T extends string> {
  key: T;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

function Tab({
  item,
  active,
  onPress,
}: {
  item: TabItem<string>;
  active: boolean;
  onPress: () => void;
}) {
  const { colors, radius } = useTheme();
  const progress = useRef(new Animated.Value(active ? 1 : 0)).current;
  const { icon: Icon, label, badge = 0 } = item;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: active ? 1 : 0,
      useNativeDriver: true,
      speed: 18,
      bounciness: 8,
    }).start();
  }, [active, progress]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={badge > 0 ? `${label}, ${badge}` : label}
      accessibilityState={{ selected: active }}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
      }}
    >
      <View
        style={{
          width: 52,
          height: 30,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* The brand yellow marks where you are; the icon stays ink. */}
        <Animated.View
          style={{
            position: 'absolute',
            width: 52,
            height: 30,
            opacity: progress,
            transform: [
              {
                scale: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.6, 1],
                }),
              },
            ],
          }}
        >
          <Fill style={{ borderRadius: radius.full, backgroundColor: colors.accent }} />
        </Animated.View>
        <Animated.View
          style={{
            transform: [
              {
                scale: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.08],
                }),
              },
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -1],
                }),
              },
            ],
          }}
        >
          <Icon
            size={21}
            color={active ? '#1A1A1A' : colors.textMuted}
            strokeWidth={active ? 2.2 : 1.8}
          />
          <CountBadge count={badge} />
        </Animated.View>
      </View>
      <AppText
        maxFontSizeMultiplier={1.1}
        weight={active ? '600' : '400'}
        tone={active ? 'text' : 'muted'}
        numberOfLines={1}
        style={{ fontSize: 10.5, lineHeight: 14 }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

export function TabBar<T extends string>({
  items,
  active,
  onChange,
}: {
  items: Array<TabItem<T>>;
  active: T;
  onChange: (key: T) => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityRole="tablist"
      style={{
        height: 62 + insets.bottom,
        paddingBottom: insets.bottom,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        flexDirection: 'row',
      }}
    >
      {items.map(item => (
        <Tab
          key={item.key}
          item={item}
          active={item.key === active}
          onPress={() => onChange(item.key)}
        />
      ))}
    </View>
  );
}
