import { CircleCheck, Package, Send } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, TextInput, View } from 'react-native';
import {
  AppBadge,
  AppButton,
  AppScreen,
  AppText,
  ErrorState,
  IconButton,
  ScreenHeader,
  Sheet,
  SkeletonList,
  StickyFooter,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { useOrdersStore } from '../../stores/useOrdersStore';
import { useSupportStore } from '../../stores/useSupportStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { SupportMessage, SupportTicket } from '../../types/platform';
import { errorMessage } from '../../utils/errors';
import { formatDateTime } from '../../utils/format';
import { isTicketActive, SUPPORT_CATEGORIES, TICKET_STATUS } from '../../utils/support';

/** Customers get no live socket, so an open conversation checks for replies now and then. */
const POLL_MS = 20000;

function Bubble({ message }: { message: SupportMessage }) {
  const { colors, tints, spacing, radius, mode } = useTheme();
  const mine = message.author === 'customer';
  return (
    <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 2 }}>
      <AppText variant="caption" tone="muted" style={{ marginHorizontal: spacing.xs }}>
        {mine ? 'You' : `${message.authorName} · Support`}
      </AppText>
      <View
        style={{
          maxWidth: '86%',
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm + 2,
          borderRadius: radius.lg,
          borderBottomRightRadius: mine ? 4 : radius.lg,
          borderBottomLeftRadius: mine ? radius.lg : 4,
          backgroundColor: mine ? colors.secondary : colors.surface,
          borderWidth: mine ? 0 : 1,
          borderColor: mode === 'dark' ? colors.border : 'rgba(0,0,0,0.06)',
        }}
      >
        <AppText style={mine ? { color: tints.onSecondary } : undefined}>{message.body}</AppText>
      </View>
      <AppText variant="caption" tone="muted" style={{ marginHorizontal: spacing.xs }}>
        {formatDateTime(message.createdAt)}
      </AppText>
    </View>
  );
}

/** One support request: the conversation with the store, and a reply box. */
export function SupportTicketScreen({ ticketId }: { ticketId: string }) {
  const { colors, tints, spacing, radius, typography } = useTheme();
  const pop = useNavStore(s => s.pop);
  const push = useNavStore(s => s.push);
  const resetTo = useNavStore(s => s.resetTo);
  const orders = useOrdersStore(s => s.orders);
  const { fetchTicket, reply, resolve } = useSupportStore();
  const summary = useSupportStore(s => s.tickets.find(t => t._id === ticketId));

  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmResolve, setConfirmResolve] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const refresh = useCallback(async () => {
    try {
      setTicket(await fetchTicket(ticketId));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [fetchTicket, ticketId]);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void refresh();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  async function send() {
    const body = draft.trim();
    if (body.length < 2 || !ticket) return;
    setSending(true);
    try {
      setTicket(await reply(ticket._id, body));
      setDraft('');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  async function markResolved() {
    if (!ticket) return;
    try {
      setTicket(await resolve(ticket._id));
      toast.success('Glad we could help');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const shown = ticket ?? null;
  const status = shown ? TICKET_STATUS[shown.status] : summary ? TICKET_STATUS[summary.status] : null;
  const order = shown?.orderId ? orders.find(o => o._id === shown.orderId) : undefined;
  const category = SUPPORT_CATEGORIES.find(c => c.value === shown?.category)?.label;

  function footer() {
    if (!shown) return null;
    if (shown.status === 'closed') {
      return (
        <StickyFooter>
          <View style={{ flex: 1, gap: spacing.sm }}>
            <AppText variant="bodySm" tone="muted" align="center">
              This request is closed. Need more help? Start a new one.
            </AppText>
            <AppButton
              label="New request"
              fullWidth
              onPress={() =>
                resetTo({ name: 'supportForm', orderId: shown.orderId, category: shown.category })
              }
            />
          </View>
        </StickyFooter>
      );
    }
    const canSend = draft.trim().length >= 2 && !sending;
    return (
      <StickyFooter>
        <View
          style={{
            flex: 1,
            minHeight: 46,
            maxHeight: 120,
            borderRadius: radius.lg,
            backgroundColor: tints.sunken,
            paddingHorizontal: spacing.md,
            justifyContent: 'center',
          }}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={shown.status === 'resolved' ? 'Reply to reopen this request' : 'Write a reply'}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
            multiline
            maxLength={4000}
            accessibilityLabel="Reply"
            maxFontSizeMultiplier={1.35}
            style={[typography.input, { color: colors.text, paddingVertical: 10 }]}
          />
        </View>
        <IconButton
          icon={Send}
          label="Send reply"
          onPress={() => {
            if (canSend) void send();
          }}
          style={{
            width: 46,
            height: 46,
            backgroundColor: canSend ? colors.primary : tints.sunken,
          }}
          color={canSend ? colors.primaryForeground : colors.textMuted}
        />
      </StickyFooter>
    );
  }

  return (
    <AppScreen
      padded={false}
      header={
        <ScreenHeader
          title={shown?.subject ?? summary?.subject ?? 'Support request'}
          subtitle={shown?.ticketNumber ?? summary?.ticketNumber}
          onBack={pop}
          right={
            shown && isTicketActive(shown.status) ? (
              <IconButton
                icon={CircleCheck}
                label="Mark as resolved"
                onPress={() => setConfirmResolve(true)}
              />
            ) : undefined
          }
        />
      }
      footer={footer()}
    >
      {!shown && failed ? (
        <ErrorState onRetry={() => void refresh()} />
      ) : !shown ? (
        <View style={{ padding: spacing.lg }}>
          <SkeletonList />
        </View>
      ) : (
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
        >
          <View style={{ gap: spacing.sm, alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
              {status ? <AppBadge label={status.label} tone={status.tone} /> : null}
              {category ? (
                <AppText variant="caption" tone="muted">
                  {category}
                </AppText>
              ) : null}
            </View>
            {shown.orderNumber ? (
              <Pressable
                disabled={!order}
                onPress={() => order && push({ name: 'orderDetail', order })}
                accessibilityRole={order ? 'button' : undefined}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: spacing.md,
                  paddingVertical: 6,
                  borderRadius: radius.full,
                  backgroundColor: tints.sunken,
                }}
              >
                <Package size={14} color={colors.textMuted} />
                <AppText variant="caption" weight="600">
                  Order {shown.orderNumber}
                </AppText>
              </Pressable>
            ) : null}
            <AppText variant="caption" tone="muted">
              Opened {formatDateTime(shown.createdAt)}
            </AppText>
          </View>

          {(shown.messages ?? []).map(m => (
            <Bubble key={m._id} message={m} />
          ))}

          {shown.status === 'open' || shown.status === 'in_progress' ? (
            <AppText variant="caption" tone="muted" align="center">
              Our team has your message and will reply here. We'll notify you.
            </AppText>
          ) : shown.status === 'resolved' ? (
            <AppText variant="caption" tone="muted" align="center">
              Marked as resolved. Still need help? Just reply below.
            </AppText>
          ) : null}
        </ScrollView>
      )}

      <Sheet
        visible={confirmResolve}
        title="Is everything sorted?"
        onClose={() => setConfirmResolve(false)}
        footer={
          <>
            <AppButton
              label="Not yet"
              variant="outline"
              onPress={() => setConfirmResolve(false)}
              style={{ flex: 1 }}
            />
            <AppButton
              label="Yes, resolved"
              onPress={() => {
                setConfirmResolve(false);
                void markResolved();
              }}
              style={{ flex: 1 }}
            />
          </>
        }
      >
        <AppText tone="muted">
          We'll mark this request as resolved. You can still reply later if you need more help.
        </AppText>
      </Sheet>
    </AppScreen>
  );
}
