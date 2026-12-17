import { CircleAlert, Lock, Mail, Phone, User } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { Pressable, StatusBar, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppButton,
  AppInput,
  type AppInputRef,
  AppScreen,
  AppText,
  BrandMark,
  GradientView,
  SegmentedControl,
} from '../components/ui';
import { useAuthStore } from '../stores/useAuthStore';
import { useTheme } from '../theme/ThemeProvider';
import { errorMessage } from '../utils/errors';

type Mode = 'signIn' | 'register';

export function LoginScreen() {
  const { colors, tints, store, radius, spacing, mode: themeMode } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);

  const [mode, setMode] = useState<Mode>('signIn');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('rajpatwal@yopmail.com');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('Raj@8771');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const emailRef = useRef<AppInputRef>(null);
  const passwordRef = useRef<AppInputRef>(null);

  const isRegister = mode === 'register';
  const minPassword = isRegister ? 8 : 6;
  const problems = {
    name: isRegister && name.trim().length < 2 ? 'Enter your full name' : '',
    email: /^\S+@\S+\.\S+$/.test(email.trim()) ? '' : 'Enter a valid email address',
    password:
      password.length >= minPassword
        ? ''
        : password
          ? `Use at least ${minPassword} characters`
          : 'Enter your password',
  };

  function switchMode(next: Mode) {
    setMode(next);
    setError('');
    setSubmitted(false);
  }

  async function handleSubmit() {
    setSubmitted(true);
    setError('');
    if (problems.name || problems.email || problems.password) return;

    setLoading(true);
    try {
      if (isRegister) {
        await register(name.trim(), email.trim(), password, phone.trim() || undefined);
      } else {
        await login(email.trim(), password);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppScreen
      scroll
      padded={false}
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
    >
      <StatusBar barStyle={themeMode === 'dark' ? 'light-content' : 'dark-content'} />
      <GradientView
        vertical
        from={tints.headerTop}
        to={tints.headerBottom}
        style={{
          minHeight: Math.round(height * 0.32),
          justifyContent: 'space-between',
          gap: spacing.xl,
          paddingTop: insets.top + spacing.xl,
          paddingHorizontal: spacing.xl,
          paddingBottom: spacing.xxl + spacing.xl,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ borderRadius: 12, backgroundColor: colors.surface, padding: 3 }}>
            <BrandMark size={36} />
          </View>
          <AppText variant="h3" numberOfLines={1} style={{ flex: 1 }}>
            {store?.name || 'Store'}
          </AppText>
        </View>
        <View>
          <AppText
            variant="editorial"
            accessibilityRole="header"
            style={{ fontSize: 32, lineHeight: 40 }}
          >
            {isRegister ? 'Make yourself at home' : 'Good to have you back'}
          </AppText>
          <AppText tone="muted" style={{ marginTop: spacing.sm }}>
            {store?.tagline || 'Sign in to pick up where you left off.'}
          </AppText>
        </View>
      </GradientView>

      <View
        style={{
          marginTop: -spacing.xl,
          borderTopLeftRadius: radius.lg + 8,
          borderTopRightRadius: radius.lg + 8,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.xl,
        }}
      >
        <SegmentedControl
          value={mode}
          onChange={switchMode}
          options={[
            { value: 'signIn', label: 'Sign in' },
            { value: 'register', label: 'Create account' },
          ]}
        />

        <View style={{ height: spacing.xl }} />

        {error ? (
          <View
            accessibilityLiveRegion="polite"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              backgroundColor: tints.errorSoft,
              borderRadius: radius.md,
              padding: spacing.md,
              marginBottom: spacing.lg,
            }}
          >
            <CircleAlert size={18} color={colors.error} />
            <AppText variant="bodySm" tone="error" style={{ flex: 1 }}>
              {error}
            </AppText>
          </View>
        ) : null}

        {isRegister ? (
          <AppInput
            label="Full name"
            icon={User}
            value={name}
            onChangeText={setName}
            autoComplete="name"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
            error={submitted ? problems.name : ''}
          />
        ) : null}

        <AppInput
          ref={emailRef}
          label="Email"
          icon={Mail}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          placeholder="you@example.com"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          error={submitted ? problems.email : ''}
        />

        {isRegister ? (
          <AppInput
            label="Phone (optional)"
            icon={Phone}
            value={phone}
            onChangeText={setPhone}
            autoComplete="tel"
            keyboardType="phone-pad"
            maxLength={30}
          />
        ) : null}

        <AppInput
          ref={passwordRef}
          label="Password"
          icon={Lock}
          value={password}
          onChangeText={setPassword}
          isPassword
          autoCapitalize="none"
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          returnKeyType="go"
          onSubmitEditing={() => void handleSubmit()}
          hint={isRegister ? 'At least 8 characters' : undefined}
          error={submitted ? problems.password : ''}
        />

        <AppButton
          label={isRegister ? 'Create account' : 'Sign in'}
          onPress={() => void handleSubmit()}
          loading={loading}
          fullWidth
          size="lg"
          style={{ marginTop: spacing.sm }}
        />

        {__DEV__ && !isRegister ? (
          <Pressable
            onPress={() => {
              setEmail('admin@ecom.local');
              setPassword('Admin@123456');
            }}
            accessibilityRole="button"
            style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <AppText variant="caption" tone="muted">
              Development build: fill in the seeded admin login
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </AppScreen>
  );
}
