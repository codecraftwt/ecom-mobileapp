import React, { useId } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export function GradientView({
  from,
  to,
  style,
  vertical = false,
  children,
}: {
  from: string;
  to: string;
  /** Top-to-bottom fade instead of the default diagonal sweep. */
  vertical?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const id = `g${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <View style={[{ overflow: 'hidden', backgroundColor: from }, style]}>
      {/* The wrapper covers the padding too; an Svg sized in percent stops at the content box. */}
      <View style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2={vertical ? '0' : '1'} y2="1">
              <Stop offset="0" stopColor={from} />
              <Stop offset="1" stopColor={to} />
            </LinearGradient>
          </Defs>
          <Rect width="100" height="100" fill={`url(#${id})`} />
        </Svg>
      </View>
      {children}
    </View>
  );
}
