import { Check, X } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Order, OrderStatus } from '../../types/platform';
import { formatDateTime } from '../../utils/format';
import { ORDER_STATUS, TRACKING_STEPS } from '../../utils/orderStatus';
import { AppText } from '../ui';

interface Step {
  status: OrderStatus;
  state: 'done' | 'current' | 'todo' | 'stopped';
  at?: string;
}

function buildSteps(order: Order): Step[] {
  const reachedAt = (status: OrderStatus) =>
    order.timeline?.find((entry) => entry.status === status)?.createdAt;

  if (order.status === 'cancelled' || order.status === 'refunded') {
    const reached = TRACKING_STEPS.filter((s) => s === 'pending' || reachedAt(s));
    return [
      ...reached.map((status) => ({ status, state: 'done' as const, at: reachedAt(status) })),
      { status: order.status, state: 'stopped', at: reachedAt(order.status) },
    ];
  }

  // Staff can skip stages, so progress follows the current status and not the timeline.
  const position = TRACKING_STEPS.indexOf(order.status);
  return TRACKING_STEPS.map((status, i) => ({
    status,
    state:
      i < position || order.status === 'delivered' ? 'done' : i === position ? 'current' : 'todo',
    at: i <= position ? reachedAt(status) : undefined,
  }));
}

export function OrderTracker({ order }: { order: Order }) {
  const { colors, tints, radius, spacing } = useTheme();
  const steps = buildSteps(order);

  return (
    <View>
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        const reached = step.state !== 'todo';
        const color =
          step.state === 'stopped' ? colors.error : reached ? colors.success : colors.border;
        return (
          <View
            key={step.status}
            accessible
            accessibilityLabel={`${ORDER_STATUS[step.status].label}, ${
              reached ? formatDateTime(step.at) || 'complete' : 'not yet'
            }`}
            style={{ flexDirection: 'row', gap: spacing.md }}
          >
            <View style={{ alignItems: 'center' }}>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: radius.full,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2,
                  borderColor: color,
                  backgroundColor:
                    step.state === 'current'
                      ? tints.successSoft
                      : reached
                        ? color
                        : colors.surface,
                }}
              >
                {step.state === 'done' ? (
                  <Check size={13} color={colors.surface} strokeWidth={3} />
                ) : step.state === 'stopped' ? (
                  <X size={13} color={colors.surface} strokeWidth={3} />
                ) : step.state === 'current' ? (
                  <View
                    style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }}
                  />
                ) : null}
              </View>
              {!last ? (
                <View
                  style={{
                    flex: 1,
                    width: 2,
                    minHeight: 24,
                    backgroundColor: step.state === 'done' ? colors.success : colors.border,
                  }}
                />
              ) : null}
            </View>
            <View style={{ flex: 1, paddingBottom: last ? 0 : spacing.lg }}>
              <AppText
                weight={step.state === 'current' || step.state === 'stopped' ? '600' : '400'}
                tone={reached ? 'text' : 'muted'}
              >
                {ORDER_STATUS[step.status].label}
              </AppText>
              {step.at ? (
                <AppText variant="caption" tone="muted">
                  {formatDateTime(step.at)}
                </AppText>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
