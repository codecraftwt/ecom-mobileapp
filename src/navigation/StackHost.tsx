import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../theme/ThemeProvider';
import { Route, StackEntry, useNavStore } from './useNavStore';

const EDGE_WIDTH = 16;

function StackScreen({
  entry,
  isTop,
  children,
}: {
  entry: StackEntry;
  isTop: boolean;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const { key, closing } = entry;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: closing ? 0 : 1,
      duration: closing ? 220 : 300,
      easing: closing ? Easing.in(Easing.cubic) : Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return;
      const nav = useNavStore.getState();
      if (closing) nav.onExited(key);
      else nav.onEntered(key);
    });
  }, [closing, key, progress]);

  // Android already has a system back gesture; iOS gets the matching edge swipe here.
  const edgeSwipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dx > 8 && Math.abs(g.dy) < g.dx,
      onPanResponderMove: (_, g) => progress.setValue(1 - Math.max(0, g.dx) / width),
      onPanResponderRelease: (_, g) => {
        if (g.dx > width * 0.3 || g.vx > 0.5) {
          useNavStore.getState().pop();
        } else {
          Animated.spring(progress, { toValue: 1, useNativeDriver: true, bounciness: 0 }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(progress, { toValue: 1, useNativeDriver: true, bounciness: 0 }).start();
      },
    }),
  ).current;

  const motion = reducedMotion
    ? { opacity: progress }
    : {
        transform: [
          { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [width, 0] }) },
        ],
      };

  return (
    <Animated.View
      pointerEvents={closing ? 'none' : 'auto'}
      accessibilityElementsHidden={!isTop}
      importantForAccessibility={isTop ? 'auto' : 'no-hide-descendants'}
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }, motion]}
    >
      {children}
      {Platform.OS === 'ios' ? <View style={styles.edge} {...edgeSwipe.panHandlers} /> : null}
    </Animated.View>
  );
}

/** Renders pushed screens over the tabs; screens underneath stay mounted and keep their scroll. */
export function StackHost({ renderRoute }: { renderRoute: (route: Route) => React.ReactNode }) {
  const stack = useNavStore((s) => s.stack);
  const topKey = [...stack].reverse().find((e) => !e.closing)?.key;

  return (
    <>
      {stack.map((entry) => (
        <StackScreen key={entry.key} entry={entry} isTop={entry.key === topKey}>
          {renderRoute(entry.route)}
        </StackScreen>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  edge: { position: 'absolute', left: 0, top: 0, bottom: 0, width: EDGE_WIDTH },
});
