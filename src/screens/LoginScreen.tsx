import { ArrowRight, Lock, Mail, Store, User, UserPlus } from 'lucide-react-native';
import React, { useState } from 'react';
import { Image, TouchableOpacity, View } from 'react-native';
import {
  AppButton,
  AppCard,
  AppInput,
  AppScreen,
  AppText,
} from '../components/ui';
import { ApiClientError, resolveMediaUrl } from '../services/api';
import { useAuthStore } from '../stores/useAuthStore';
import { useTheme } from '../theme/ThemeProvider';

export function LoginScreen() {
  const { colors, store, theme, mode, radius, spacing, shadows } = useTheme();
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('admin@ecom.local');
  const [password, setPassword] = useState('Admin@123456');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const logoUrl =
    mode === 'dark'
      ? theme?.branding.logoDarkUrl || theme?.branding.logoLightUrl
      : theme?.branding.logoLightUrl;

  function switchMode(registerMode: boolean) {
    setError('');
    setIsRegister(registerMode);
    if (registerMode) {
      setEmail('');
      setPassword('');
    } else {
      setEmail('admin@ecom.local');
      setPassword('Admin@123456');
    }
  }

  async function handleSubmit() {
    setError('');
    if (isRegister && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to connect to server');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppScreen scroll contentContainerStyle={{ justifyContent: 'center' }}>
      <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
        {logoUrl ? (
          <Image
            source={{ uri: resolveMediaUrl(logoUrl) }}
            style={{ width: 68, height: 68, borderRadius: radius.md, marginBottom: spacing.md }}
            resizeMode="contain"
          />
        ) : (
          <View
            style={[
              {
                width: 68,
                height: 68,
                borderRadius: radius.md,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: spacing.md,
              },
              shadows.md,
            ]}
          >
            <Store size={30} color={colors.primaryForeground} />
          </View>
        )}

        <AppText variant="h1" align="center">
          {store?.name || 'E-Commerce Store'}
        </AppText>
        <AppText variant="bodySm" tone="muted" align="center" style={{ marginTop: spacing.xs }}>
          {store?.tagline || 'Shop or manage your store'}
        </AppText>
      </View>

      <AppCard>
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.background,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            padding: spacing.xs,
            marginBottom: spacing.lg,
          }}
        >
          {[
            { key: false, label: 'Sign In' },
            { key: true, label: 'Create Account' },
          ].map(({ key, label }) => {
            const active = isRegister === key;
            return (
              <TouchableOpacity
                key={label}
                onPress={() => switchMode(key)}
                style={{
                  flex: 1,
                  paddingVertical: spacing.sm,
                  borderRadius: radius.sm,
                  backgroundColor: active ? colors.primary : 'transparent',
                  alignItems: 'center',
                }}
              >
                <AppText
                  variant="bodySm"
                  weight="600"
                  tone={active ? 'primaryForeground' : 'muted'}
                >
                  {label}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </View>

        {error ? (
          <View
            style={{
              borderWidth: 1,
              borderColor: colors.error,
              backgroundColor: colors.background,
              borderRadius: radius.sm,
              padding: spacing.md,
              marginBottom: spacing.md,
            }}
          >
            <AppText variant="bodySm" tone="error">
              {error}
            </AppText>
          </View>
        ) : null}

        {isRegister ? (
          <AppInput
            label="Full Name"
            icon={User}
            value={name}
            onChangeText={setName}
            placeholder="Alex Shopper"
          />
        ) : null}

        <AppInput
          label="Email Address"
          icon={Mail}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="you@example.com"
        />

        <AppInput
          label="Password"
          icon={Lock}
          value={password}
          onChangeText={setPassword}
          isPassword
          placeholder="••••••••"
        />

        <AppButton
          label={isRegister ? 'Create Customer Account' : 'Sign In'}
          icon={isRegister ? UserPlus : ArrowRight}
          onPress={() => void handleSubmit()}
          loading={loading}
          fullWidth
          size="lg"
          style={{ marginTop: spacing.xs }}
        />
      </AppCard>
    </AppScreen>
  );
}
