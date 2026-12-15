import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, ViewStyle } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** Step between items in a staggered list, and the most any item waits. */
export const STAGGER_MS = 45;
const MAX_DELAY_MS = 360;

/** Delay for the n-th item of a cascading list. */
export const staggerDelay = (index: number) =>
  Math.min(index * STAGGER_MS, MAX_DELAY_MS);

/**
 * Fades its content in while it rises a few points, once, when it first mounts.
 * With reduce motion on, content simply appears.
 */
export function FadeIn({
  children,
  delay = 0,
  offset = 14,
  duration = 380,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  offset?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [delay, duration, progress]);

  if (reduced) return <Animated.View style={style}>{children}</Animated.View>;

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [offset, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Flattens fragments so each real child gets its own place in the cascade, with a key unique to its path. */
function flatten(
  children: React.ReactNode,
  path = '',
): Array<{ key: string; node: React.ReactNode }> {
  return React.Children.toArray(children).flatMap((child, i) => {
    const key = `${path}/${
      React.isValidElement(child) && child.key != null ? child.key : i
    }`;
    return React.isValidElement<{ children?: React.ReactNode }>(child) &&
      child.type === React.Fragment
      ? flatten(child.props.children, key)
      : [{ key, node: child }];
  });
}

/** Wraps each child in a FadeIn, one after another. */
export function Cascade({ children }: { children: React.ReactNode }) {
  return (
    <>
      {flatten(children).map(({ key, node }, i) => (
        <FadeIn key={key} delay={staggerDelay(i)}>
          {node}
        </FadeIn>
      ))}
    </>
  );
}
