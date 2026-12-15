import { CalendarDays, Lock, Mail, Phone, User } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  AppButton,
  AppInput,
  AppScreen,
  AppText,
  Chip,
  ScreenHeader,
  SectionTitle,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { CustomerGender } from '../../types/platform';
import { errorMessage } from '../../utils/errors';

const GENDERS: { value: CustomerGender; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'unspecified', label: 'Rather not say' },
];

/** "1994-03-07" -> "07/03/1994" */
function isoToDisplay(iso: string | null | undefined): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : '';
}

/** Adds the slashes as the shopper types digits: 0703 -> 07/03. */
function maskDate(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)];
  return parts.filter(Boolean).join('/');
}

/** "07/03/1994" -> "1994-03-07", '' for empty, null when invalid. */
function displayToIso(value: string): string | null | '' {
  if (!value) return '';
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const [, d, m, y] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  const valid =
    date.getFullYear() === Number(y) &&
    date.getMonth() === Number(m) - 1 &&
    date.getDate() === Number(d) &&
    date < new Date() &&
    Number(y) > 1900;
  return valid ? `${y}-${m}-${d}` : null;
}

const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/;

export function EditProfileScreen() {
  const { colors, spacing } = useTheme();
  const pop = useNavStore(s => s.pop);
  const user = useAuthStore(s => s.user);
  const profile = useAuthStore(s => s.profile);
  const loadProfile = useAuthStore(s => s.loadProfile);
  const updateProfile = useAuthStore(s => s.updateProfile);

  const [name, setName] = useState(profile?.name ?? user?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [dob, setDob] = useState(isoToDisplay(profile?.dateOfBirth));
  const [gender, setGender] = useState<CustomerGender | null>(profile?.gender ?? null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Fill the form once fresh details arrive, unless the shopper already began editing.
  useEffect(() => {
    loadProfile().catch(() => undefined);
  }, [loadProfile]);
  useEffect(() => {
    if (!profile || dirty) return;
    setName(profile.name);
    setPhone(profile.phone);
    setDob(isoToDisplay(profile.dateOfBirth));
    setGender(profile.gender);
  }, [profile, dirty]);

  const nameError = name.trim().length < 2 ? 'Enter your full name' : '';
  const phoneError =
    phone.trim() && !PHONE_PATTERN.test(phone.trim()) ? 'Enter a valid mobile number' : '';
  const dobIso = displayToIso(dob);
  const dobError = dobIso === null ? 'Enter a real date as DD/MM/YYYY' : '';

  function edit<T>(setter: (v: T) => void) {
    return (value: T) => {
      setter(value);
      setDirty(true);
    };
  }

  async function save() {
    setSubmitted(true);
    if (nameError || phoneError || dobError) return;
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        dateOfBirth: dobIso || null,
        gender,
      });
      toast.success('Profile updated');
      pop();
    } catch (err) {
      toast.error(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <AppScreen
      scroll
      header={<ScreenHeader title="Edit profile" onBack={pop} />}
      style={{ backgroundColor: colors.surface }}
    >
      <SectionTitle>Personal details</SectionTitle>
      <View style={{ height: spacing.md }} />
      <AppInput
        label="Full name"
        icon={User}
        autoComplete="name"
        autoCapitalize="words"
        value={name}
        onChangeText={edit(setName)}
        error={submitted ? nameError : ''}
      />
      <AppInput
        label="Mobile number"
        icon={Phone}
        autoComplete="tel"
        keyboardType="phone-pad"
        placeholder="+91 98765 43210"
        value={phone}
        onChangeText={edit(setPhone)}
        hint="Used by the delivery partner to reach you"
        error={submitted ? phoneError : ''}
      />
      <AppInput
        label="Date of birth (optional)"
        icon={CalendarDays}
        keyboardType="number-pad"
        placeholder="DD/MM/YYYY"
        maxLength={10}
        value={dob}
        onChangeText={value => {
          setDob(maskDate(value));
          setDirty(true);
        }}
        hint="We may send you a birthday treat"
        error={submitted ? dobError : ''}
      />

      <AppText variant="bodySm" weight="600" style={{ marginBottom: 6 }}>
        Gender (optional)
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.sm,
          marginBottom: spacing.xl,
        }}
      >
        {GENDERS.map(option => (
          <Chip
            key={option.value}
            label={option.label}
            selected={gender === option.value}
            onPress={() => {
              setGender(gender === option.value ? null : option.value);
              setDirty(true);
            }}
          />
        ))}
      </View>

      <SectionTitle>Sign-in details</SectionTitle>
      <View style={{ height: spacing.md }} />
      <AppInput
        label="Email"
        icon={Mail}
        value={profile?.email ?? user?.email ?? ''}
        editable={false}
        hint="Your email is how you sign in, so it can't be changed here"
        style={{ color: colors.textMuted }}
      />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          marginBottom: spacing.xl,
        }}
      >
        <Lock size={14} color={colors.textMuted} />
        <AppText variant="bodySm" tone="muted" style={{ flex: 1 }}>
          Your details are only used for your orders and deliveries.
        </AppText>
      </View>

      <AppButton
        label="Save changes"
        size="lg"
        fullWidth
        loading={saving}
        onPress={() => void save()}
      />
    </AppScreen>
  );
}
