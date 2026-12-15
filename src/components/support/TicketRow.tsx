import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { SupportTicket } from '../../types/platform';
import { formatDateTime } from '../../utils/format';
import { TICKET_STATUS } from '../../utils/support';
import { AppBadge, AppText } from '../ui';

/** One support request in a list: status, title and the latest message. */
export function TicketRow({
  ticket,
  onPress,
}: {
  ticket: SupportTicket;
  onPress: () => void;
}) {
  const { colors, tints, spacing, radius, mode } = useTheme();
  const status = TICKET_STATUS[ticket.status];
  const last = ticket.lastMessage;
  const preview = last
    ? `${last.author === 'staff' ? `${last.authorName}: ` : 'You: '}${last.body}`
    : '';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${ticket.unread ? 'New reply. ' : ''}${ticket.subject}, ${
        status.label
      }, ${ticket.ticketNumber}`}
      style={({ pressed }) => ({
        gap: spacing.xs,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: ticket.unread ? tints.cream : colors.surface,
        borderWidth: 1,
        borderColor: ticket.unread
          ? colors.accent
          : mode === 'dark'
          ? colors.border
          : 'rgba(0,0,0,0.06)',
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <AppBadge label={status.label} tone={status.tone} />
        <AppText variant="caption" tone="muted" style={{ flex: 1 }} numberOfLines={1}>
          {ticket.ticketNumber}
          {ticket.orderNumber ? ` · ${ticket.orderNumber}` : ''}
        </AppText>
        {ticket.unread ? (
          <View
            style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.text }}
          />
        ) : null}
      </View>
      <AppText weight="600" numberOfLines={1}>
        {ticket.subject}
      </AppText>
      {preview ? (
        <AppText variant="bodySm" tone="muted" numberOfLines={2}>
          {preview}
        </AppText>
      ) : null}
      <AppText variant="caption" tone="muted">
        {formatDateTime(ticket.lastMessageAt)}
      </AppText>
    </Pressable>
  );
}
