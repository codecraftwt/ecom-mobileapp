import { X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { AppButton } from './AppButton';
import { AppText } from './AppText';
import { Fill } from './Fill';
import { IconButton } from './IconButton';

/** Bottom sheet that slides over a dimmed screen. */
export function Sheet({
  visible,
  title,
  onClose,
  children,
  footer,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { colors, tints, radius, spacing } = useTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) setMounted(true);
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 280 : 200,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
  }, [visible, progress]);

  if (!mounted) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.container}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { opacity: progress }]}
        >
          <Fill style={{ backgroundColor: tints.scrim }} />
          <Pressable
            style={styles.flex}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
          />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          style={{
            maxHeight: height * 0.86,
            paddingBottom: insets.bottom + (footer ? 0 : spacing.md),
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [height * 0.86, 0],
                }),
              },
            ],
          }}
        >
          <Fill
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.lg + 8,
              borderTopRightRadius: radius.lg + 8,
            }}
          />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingLeft: spacing.xl,
              paddingRight: spacing.sm,
              paddingTop: spacing.md,
              paddingBottom: spacing.xs,
            }}
          >
            <AppText variant="h2" numberOfLines={2} accessibilityRole="header" style={styles.flex}>
              {title}
            </AppText>
            <IconButton icon={X} label="Close" onPress={onClose} />
          </View>
          <ScrollView
            style={styles.body}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.lg }}
          >
            {children}
          </ScrollView>
          {footer ? (
            <View
              style={{
                flexDirection: 'row',
                gap: spacing.md,
                paddingHorizontal: spacing.xl,
                paddingVertical: spacing.md,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              {footer}
            </View>
          ) : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet
      visible={visible}
      title={title}
      onClose={onClose}
      footer={
        <>
          <AppButton label="Cancel" variant="outline" onPress={onClose} style={styles.flex} />
          <AppButton
            label={confirmLabel}
            variant="danger"
            onPress={() => {
              onClose();
              onConfirm();
            }}
            style={styles.flex}
          />
        </>
      }
    >
      <AppText tone="muted">{message}</AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  flex: { flex: 1 },
  body: { flexGrow: 0, flexShrink: 1 },
});
