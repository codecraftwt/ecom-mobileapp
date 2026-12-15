import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native';

interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
}

/**
 * Keys that place the control among its siblings. They stay on the animated
 * wrapper; everything else (colours, borders, padding, inner layout) goes on
 * the plain Pressable inside.
 */
const OUTER_KEYS = new Set<string>([
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'zIndex',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'marginHorizontal',
  'marginVertical',
  'flex',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'alignSelf',
  'width',
  'height',
  'minWidth',
  'maxWidth',
  'minHeight',
  'maxHeight',
  'aspectRatio',
]);

export function splitStyle(style: StyleProp<ViewStyle>) {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(flat)) {
    (OUTER_KEYS.has(key) ? outer : inner)[key] = value;
  }
  return { outer: outer as ViewStyle, inner: inner as ViewStyle };
}

/**
 * The app's standard touch target: dips slightly under the finger and springs back.
 *
 * The scale runs on a wrapper that carries no colours. With the native driver, a
 * view's static style can be re-applied from a stale copy when the animation runs,
 * which used to bring back the previous theme's colours after a dark/light switch.
 */
export function PressableScale({
  children,
  style,
  scaleTo = 0.97,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const { outer, inner } = splitStyle(style);

  const springTo = (toValue: number) =>
    Animated.spring(scale, { toValue, useNativeDriver: true, speed: 40, bounciness: 5 }).start();

  return (
    <Animated.View style={[outer, { transform: [{ scale }] }]}>
      <Pressable
        accessibilityRole="button"
        {...rest}
        onPressIn={(e) => {
          springTo(scaleTo);
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          springTo(1);
          onPressOut?.(e);
        }}
        style={[{ flexGrow: 1 }, inner]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
