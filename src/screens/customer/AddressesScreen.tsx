import {
  Briefcase,
  Check,
  House,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react-native';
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
  IconTile,
  ScreenHeader,
  StickyFooter,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { useShopper, useShopperStore } from '../../stores/useShopperStore';
import { useTheme } from '../../theme/ThemeProvider';
import { withAlpha } from '../../utils/color';

export function AddressesScreen() {
  const { colors, tints, spacing, radius, mode } = useTheme();
  const push = useNavStore(s => s.push);
  const pop = useNavStore(s => s.pop);
  // Opened from checkout, choosing an address should take the shopper straight back.
  const fromCheckout = useNavStore(s =>
    s.stack.some(e => e.route.name === 'checkout'),
  );
  const addresses = useShopper(s => s.addresses);
  const { removeAddress, setDefaultAddress } = useShopperStore.getState();
  const [removing, setRemoving] = useState<string | null>(null);

  return (
    <AppScreen
      scroll
      header={<ScreenHeader tinted title="Delivery addresses" onBack={pop} />}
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

      {addresses.map(a => {
        const label = a.label.toLowerCase();
        const icon = label.includes('home')
          ? House
          : label.includes('work') || label.includes('office')
          ? Briefcase
          : MapPin;
        return (
          <View
            key={a.id}
            style={{
              backgroundColor: a.isDefault ? tints.cream : colors.surface,
              borderRadius: radius.lg,
              borderWidth: a.isDefault ? 1.5 : 1,
              borderColor: a.isDefault
                ? colors.accent
                : mode === 'dark'
                ? colors.border
                : 'rgba(0,0,0,0.06)',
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
              style={{
                flexDirection: 'row',
                gap: spacing.md,
                padding: spacing.lg,
              }}
            >
              <IconTile icon={icon} size={40} />
              <View style={{ flex: 1, gap: 3 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                  }}
                >
                  <AppText
                    variant="h3"
                    numberOfLines={1}
                    style={{ flexShrink: 1 }}
                  >
                    {a.name}
                  </AppText>
                  <AppBadge label={a.label} />
                </View>
                <AppText variant="bodySm" tone="muted">
                  {[a.line1, a.line2, a.city, a.state]
                    .filter(Boolean)
                    .join(', ')}{' '}
                  {a.postalCode}, {a.country}
                </AppText>
                {a.phone ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Phone size={13} color={colors.textMuted} />
                    <AppText variant="bodySm" tone="muted">
                      {a.phone}
                    </AppText>
                  </View>
                ) : null}
              </View>
              {/* Radio: filled ink with a tick when this is where orders go. */}
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  borderWidth: a.isDefault ? 0 : 1.5,
                  borderColor: colors.textMuted,
                  backgroundColor: a.isDefault ? colors.text : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {a.isDefault ? (
                  <Check size={13} color={colors.surface} strokeWidth={3} />
                ) : null}
              </View>
            </Pressable>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.sm,
                borderTopWidth: 1,
                borderTopColor: a.isDefault
                  ? withAlpha(colors.accent, 0.5)
                  : colors.border,
              }}
            >
              <AppText
                variant="caption"
                weight="700"
                tone={a.isDefault ? 'success' : 'muted'}
                style={{ flex: 1 }}
              >
                {a.isDefault ? '✓ Delivering here' : 'Tap to deliver here'}
              </AppText>
              <IconButton
                icon={Pencil}
                size={16}
                label={`Edit ${a.label} address`}
                onPress={() => push({ name: 'addressForm', addressId: a.id })}
                style={{
                  width: 36,
                  height: 36,
                  backgroundColor: a.isDefault ? colors.surface : tints.sunken,
                }}
              />
              <IconButton
                icon={Trash2}
                size={16}
                color={colors.error}
                label={`Delete ${a.label} address`}
                onPress={() => setRemoving(a.id)}
                style={{
                  width: 36,
                  height: 36,
                  backgroundColor: tints.errorSoft,
                }}
              />
            </View>
          </View>
        );
      })}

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
