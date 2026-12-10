import React, { useState } from 'react';
import { Switch, View } from 'react-native';
import {
  AppButton,
  AppInput,
  AppScreen,
  AppText,
  Chip,
  ScreenHeader,
  StickyFooter,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { useShopper, useShopperStore } from '../../stores/useShopperStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { SavedAddress } from '../../types/platform';

const LABELS = ['Home', 'Work', 'Other'];

type Field = 'name' | 'line1' | 'city' | 'state' | 'postalCode' | 'country';

// Same minimum lengths the checkout endpoint enforces.
const REQUIRED: Record<Field, { min: number; message: string }> = {
  name: { min: 1, message: 'Enter who should receive the order' },
  line1: { min: 2, message: 'Enter a street address' },
  city: { min: 1, message: 'Enter a city' },
  state: { min: 1, message: 'Enter a state' },
  postalCode: { min: 2, message: 'Enter a postal code' },
  country: { min: 2, message: 'Enter a country' },
};

export function AddressFormScreen({ addressId }: { addressId?: string }) {
  const { colors, spacing } = useTheme();
  const pop = useNavStore((s) => s.pop);
  const userName = useAuthStore((s) => s.user?.name ?? '');
  const addresses = useShopper((s) => s.addresses);
  const saveAddress = useShopperStore((s) => s.saveAddress);
  const existing = addresses.find((a) => a.id === addressId);

  const [form, setForm] = useState<SavedAddress>(
    () =>
      existing ?? {
        id: `${Date.now()}`,
        label: 'Home',
        name: userName,
        phone: '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        postalCode: '',
        country: addresses[0]?.country ?? '',
        isDefault: true,
      },
  );
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  function field(key: Field | 'phone' | 'line2') {
    return {
      value: form[key],
      onChangeText: (value: string) => {
        setForm((f) => ({ ...f, [key]: value }));
        setErrors((e) => ({ ...e, [key]: undefined }));
      },
      error: errors[key as Field],
    };
  }

  function save() {
    const trimmed = { ...form };
    (['name', 'phone', 'line1', 'line2', 'city', 'state', 'postalCode', 'country'] as const).forEach(
      (key) => {
        trimmed[key] = form[key].trim();
      },
    );
    const found: Partial<Record<Field, string>> = {};
    (Object.keys(REQUIRED) as Field[]).forEach((key) => {
      if (trimmed[key].length < REQUIRED[key].min) found[key] = REQUIRED[key].message;
    });
    if (Object.keys(found).length > 0) {
      setErrors(found);
      toast.error('Please fill in the highlighted fields');
      return;
    }
    saveAddress(trimmed);
    toast.success('Address saved');
    pop();
  }

  const half = { flex: 1 };

  return (
    <AppScreen
      scroll
      header={<ScreenHeader title={existing ? 'Edit address' : 'Add address'} onBack={pop} />}
      footer={
        <StickyFooter>
          <AppButton label="Save address" size="lg" onPress={save} style={{ flex: 1 }} />
        </StickyFooter>
      }
      style={{ backgroundColor: colors.surface }}
    >
      <AppInput label="Full name" autoComplete="name" {...field('name')} />
      <AppInput
        label="Phone (optional)"
        keyboardType="phone-pad"
        autoComplete="tel"
        hint="So the courier can reach you"
        {...field('phone')}
      />
      <AppInput label="Street address" autoComplete="address-line1" {...field('line1')} />
      <AppInput
        label="Apartment, floor, landmark (optional)"
        autoComplete="address-line2"
        {...field('line2')}
      />
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <AppInput label="City" containerStyle={half} {...field('city')} />
        <AppInput label="State" containerStyle={half} {...field('state')} />
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <AppInput
          label="Postal code"
          autoComplete="postal-code"
          autoCapitalize="characters"
          containerStyle={half}
          {...field('postalCode')}
        />
        <AppInput label="Country" autoComplete="country" containerStyle={half} {...field('country')} />
      </View>

      <AppText variant="bodySm" weight="600">
        Save as
      </AppText>
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
        {LABELS.map((label) => (
          <Chip
            key={label}
            label={label}
            selected={form.label === label}
            onPress={() => setForm((f) => ({ ...f, label }))}
          />
        ))}
      </View>

      {addresses.length > 0 && !existing?.isDefault ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: spacing.xl,
          }}
        >
          <AppText>Deliver here by default</AppText>
          <Switch
            value={form.isDefault}
            onValueChange={(isDefault) => setForm((f) => ({ ...f, isDefault }))}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor="#FFFFFF"
            accessibilityLabel="Deliver here by default"
          />
        </View>
      ) : null}
    </AppScreen>
  );
}
