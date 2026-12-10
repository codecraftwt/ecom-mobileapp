import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { AppButton, AppScreen, AppText, ScreenHeader } from '../components/ui';
import { useTheme } from '../theme/ThemeProvider';
import { errorMessage } from '../utils/errors';

interface OtpVerificationScreenProps {
  /** Where the code went, e.g. a masked phone number or email. */
  destination: string;
  length?: number;
  resendAfterSeconds?: number;
  /** Reject to show the error under the code. */
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  onBack: () => void;
}

/**
 * Code entry for phone or email verification. The API has no OTP endpoints yet, so no flow
 * opens this screen: render it after register or login once `onVerify` has something to call.
 */
export function OtpVerificationScreen({
  destination,
  length = 6,
  resendAfterSeconds = 30,
  onVerify,
  onResend,
  onBack,
}: OtpVerificationScreenProps) {
  const { colors, tints, radius, spacing } = useTheme();
  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(resendAfterSeconds);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  async function verify(value: string) {
    setVerifying(true);
    setError('');
    try {
      await onVerify(value);
    } catch (err) {
      setError(errorMessage(err));
      setCode('');
      input.current?.focus();
    } finally {
      setVerifying(false);
    }
  }

  function handleChange(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, length);
    setCode(digits);
    setError('');
    if (digits.length === length && !verifying) void verify(digits);
  }

  async function resend() {
    setError('');
    try {
      await onResend();
      setCode('');
      setSecondsLeft(resendAfterSeconds);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <AppScreen
      scroll
      header={<ScreenHeader title="Verify it's you" onBack={onBack} />}
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: spacing.xl }}
    >
      <AppText variant="h1">Enter the code</AppText>
      <AppText tone="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.xl }}>
        We sent a {length}-digit code to {destination}.
      </AppText>

      <Pressable
        accessible={false}
        onPress={() => input.current?.focus()}
        style={{ flexDirection: 'row', gap: spacing.sm }}
      >
        {Array.from({ length }, (_, i) => {
          const active = focused && i === Math.min(code.length, length - 1);
          return (
            <View
              key={i}
              style={{
                flex: 1,
                height: 58,
                maxWidth: 58,
                borderRadius: radius.md,
                borderWidth: 1.5,
                borderColor: error ? colors.error : active ? colors.primary : colors.border,
                backgroundColor: code[i] ? tints.primarySoft : colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText variant="h1" maxFontSizeMultiplier={1.1}>
                {code[i] ?? ''}
              </AppText>
            </View>
          );
        })}
        {/* One real field under the boxes, so paste and SMS autofill work. */}
        <TextInput
          ref={input}
          testID="otp-input"
          value={code}
          onChangeText={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoFocus
          caretHidden
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          accessibilityLabel={`${length}-digit code`}
          style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0.01 }}
        />
      </Pressable>

      {error ? (
        <AppText
          variant="bodySm"
          tone="error"
          accessibilityLiveRegion="polite"
          style={{ marginTop: spacing.md }}
        >
          {error}
        </AppText>
      ) : null}

      <AppButton
        label="Verify"
        size="lg"
        fullWidth
        loading={verifying}
        disabled={code.length < length}
        onPress={() => void verify(code)}
        style={{ marginTop: spacing.xl }}
      />
      <AppButton
        label={secondsLeft > 0 ? `Send a new code in ${secondsLeft}s` : 'Send a new code'}
        variant="ghost"
        fullWidth
        disabled={secondsLeft > 0}
        onPress={() => void resend()}
        style={{ marginTop: spacing.sm }}
      />
    </AppScreen>
  );
}
