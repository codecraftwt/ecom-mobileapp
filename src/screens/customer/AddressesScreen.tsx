import { CircleCheck, MapPin, Pencil, Plus, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  AppBadge,
  AppButton,
  AppScreen,
  AppText,
  ConfirmSheet,
  EmptyState,
  IconButton,
  ScreenHeader,
  StickyFooter,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { useShopper, useShopperStore } from '../../stores/useShopperStore';
import { useTheme } from '../../theme/ThemeProvider';

export function AddressesScreen() {
  const { colors, spacing, radius } = useTheme();
  const push = useNavStore((s) => s.push);
  const pop = useNavStore((s) => s.pop);
  // Opened from checkout, choosing an address should take the shopper straight back.
  const fromCheckout = useNavStore((s) => s.stack.some((e) => e.route.name === 'checkout'));
  const addresses = useShopper((s) => s.addresses);
  const { removeAddress, setDefaultAddress } = useShopperStore.getState();
  const [removing, setRemoving] = useState<string | null>(null);

  return (
    <AppScreen
      scroll
      header={<ScreenHeader title="Delivery addresses" onBack={pop} />}
      footer={
        addresses.length > 0 ? (
          <StickyFooter>
            <AppButton
              label="Add new address"
              icon={Plus}
              size="lg"
              onPress={() => push({ name: 'addressForm' })}
              style={{ flex: 1 }}
            />
          </StickyFooter>
        ) : null
      }
      contentContainerStyle={{ gap: spacing.md }}
    >
      {addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No addresses saved"
          message="Add one now and checkout takes a couple of taps."
          actionLabel="Add address"
          onAction={() => push({ name: 'addressForm' })}
        />
      ) : null}

      {addresses.map((a) => (
        <View
          key={a.id}
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            borderWidth: 1.5,
            borderColor: a.isDefault ? colors.primary : colors.surface,
          }}
        >
          <Pressable
            onPress={() => {
              setDefaultAddress(a.id);
              if (fromCheckout) pop();
            }}
            accessibilityRole="radio"
            accessibilityLabel={`Deliver to ${a.label}, ${a.line1}`}
            accessibilityState={{ checked: a.isDefault }}
            style={{ padding: spacing.lg, paddingBottom: spacing.xs, gap: 3 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <AppText variant="h3">{a.name}</AppText>
              <AppBadge label={a.label} />
              <View style={{ flex: 1 }} />
              {a.isDefault ? <CircleCheck size={20} color={colors.primary} /> : null}
            </View>
            <AppText variant="bodySm" tone="muted">
              {[a.line1, a.line2, a.city, a.state].filter(Boolean).join(', ')} {a.postalCode},{' '}
              {a.country}
            </AppText>
            {a.phone ? (
              <AppText variant="bodySm" tone="muted">
                {a.phone}
              </AppText>
            ) : null}
          </Pressable>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingLeft: spacing.lg,
              paddingRight: spacing.xs,
            }}
          >
            <AppText
              variant="caption"
              weight={a.isDefault ? '600' : '400'}
              tone={a.isDefault ? 'primary' : 'muted'}
              style={{ flex: 1 }}
            >
              {a.isDefault ? 'Delivering here' : 'Tap to deliver here'}
            </AppText>
            <IconButton
              icon={Pencil}
              size={17}
              label={`Edit ${a.label} address`}
              onPress={() => push({ name: 'addressForm', addressId: a.id })}
            />
            <IconButton
              icon={Trash2}
              size={17}
              label={`Delete ${a.label} address`}
              onPress={() => setRemoving(a.id)}
            />
          </View>
        </View>
      ))}

      <ConfirmSheet
        visible={removing !== null}
        title="Delete this address?"
        message="You can add it again at any time."
        confirmLabel="Delete"
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) removeAddress(removing);
        }}
      />
    </AppScreen>
  );
}
