import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  RefreshControl,
  ScrollView,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Cascade } from './FadeIn';

interface AppScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** Fixed above the scrolling content. */
  header?: React.ReactNode;
  /** Fixed below the scrolling content. */
  footer?: React.ReactNode;
  onRefresh?: () => Promise<void>;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/** Themed pull-to-refresh for any ScrollView or FlatList. */
export function useRefresh(onRefresh: () => Promise<void>) {
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  return (
    <RefreshControl
      refreshing={refreshing}
      colors={[colors.primary]}
      tintColor={colors.primary}
      progressBackgroundColor={colors.surface}
      onRefresh={() => {
        setRefreshing(true);
        onRefresh().finally(() => setRefreshing(false));
      }}
    />
  );
}

const noRefresh = async () => {};

export function AppScreen({
  children,
  scroll = false,
  padded = true,
  header,
  footer,
  onRefresh,
  style,
  contentContainerStyle,
}: AppScreenProps) {
  const { tints, spacing } = useTheme();
  const basePadding = padded ? spacing.lg : 0;
  const refreshControl = useRefresh(onRefresh ?? noRefresh);

  return (
    <KeyboardAvoidingView
      style={[{ flex: 1, backgroundColor: tints.canvas }, style]}
      behavior="padding"
    >
      {header}
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={onRefresh ? refreshControl : undefined}
          contentContainerStyle={[{ padding: basePadding, flexGrow: 1 }, contentContainerStyle]}
        >
          {/* Sections cascade in, one after another, when the screen opens. */}
          <Cascade>{children}</Cascade>
        </ScrollView>
      ) : (
        <View style={[{ flex: 1, padding: basePadding }, contentContainerStyle]}>{children}</View>
      )}
      {footer}
    </KeyboardAvoidingView>
  );
}
