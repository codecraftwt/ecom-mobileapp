import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

/**
 * A background layer that fills its parent. Put theme colours here rather than on
 * a native-driven Animated.View: such a view can re-apply a stale copy of its static
 * style when an animation runs, bringing back the previous theme's colours.
 */
export function Fill({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]} />;
}
