import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { Fill } from './Fill';

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors, tints, radius } = useTheme();
  const [width, setWidth] = useState(0);
  const index = options.findIndex((o) => o.value === value);
  const position = useRef(new Animated.Value(0)).current;
  const segment = Math.max(0, (width - 8) / options.length);

  useEffect(() => {
    Animated.spring(position, {
      toValue: index * segment,
      useNativeDriver: true,
      speed: 22,
      bounciness: 3,
    }).start();
  }, [index, position, segment]);

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: 'row',
        padding: 4,
        borderRadius: radius.md + 2,
        backgroundColor: tints.skeleton,
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          top: 4,
          bottom: 4,
          left: 4,
          width: segment,
          transform: [{ translateX: position }],
        }}
      >
        <Fill style={{ borderRadius: radius.md, backgroundColor: colors.surface }} />
      </Animated.View>
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => onChange(option.value)}
          accessibilityRole="tab"
          accessibilityState={{ selected: option.value === value }}
          style={{ flex: 1, height: 42, alignItems: 'center', justifyContent: 'center' }}
        >
          <AppText
            variant="bodySm"
            weight="600"
            tone={option.value === value ? 'text' : 'muted'}
            numberOfLines={1}
          >
            {option.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}
