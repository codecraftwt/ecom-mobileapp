import { Lock } from 'lucide-react-native';
import React, { useState } from 'react';
import { AppButton, AppInput, AppScreen, AppText, ScreenHeader } from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { apiFetch } from '../../services/api';
import { useAuthStore } from '../../stores/useAuthStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { errorMessage } from '../../utils/errors';

export function ChangePasswordScreen() {
  const { colors, spacing } = useTheme();
  const pop = useNavStore((s) => s.pop);
  const logout = useAuthStore((s) => s.logout);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const nextError = next.length < 8 ? 'Use at least 8 characters' : '';
  const repeatError = repeat !== next ? "The passwords don't match" : '';

  async function save() {
    setSubmitted(true);
    setError('');
    if (!current || nextError || repeatError) return;
    setSaving(true);
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      // The API ends every session when the password changes.
      await logout();
      toast.success('Password changed. Sign in with your new one.');
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <AppScreen
      scroll
      header={<ScreenHeader title="Change password" onBack={pop} />}
      style={{ backgroundColor: colors.surface }}
    >
      <AppText tone="muted" style={{ marginBottom: spacing.xl }}>
        You'll be signed out on all devices and asked to sign in again.
      </AppText>
      <AppInput
        label="Current password"
        icon={Lock}
        isPassword
        autoComplete="current-password"
        value={current}
        onChangeText={(value) => {
          setCurrent(value);
          setError('');
        }}
        error={error || (submitted && !current ? 'Enter your current password' : '')}
      />
      <AppInput
        label="New password"
        icon={Lock}
        isPassword
        autoComplete="new-password"
        value={next}
        onChangeText={setNext}
        hint="At least 8 characters"
        error={submitted ? nextError : ''}
      />
      <AppInput
        label="Repeat new password"
        icon={Lock}
        isPassword
        autoComplete="new-password"
        value={repeat}
        onChangeText={setRepeat}
        error={submitted ? repeatError : ''}
      />
      <AppButton
        label="Change password"
        size="lg"
        fullWidth
        loading={saving}
        onPress={() => void save()}
      />
    </AppScreen>
  );
}
