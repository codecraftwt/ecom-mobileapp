import {
  ChevronDown,
  Headset,
  Mail,
  MessagesSquare,
  Phone,
  Search,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TicketRow } from '../../components/support/TicketRow';
import {
  AppButton,
  AppCard,
  AppInput,
  AppScreen,
  AppText,
  IconTile,
  ListRow,
  ScreenHeader,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { useSupportStore } from '../../stores/useSupportStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { plural } from '../../utils/format';
import { buildFaqs, Faq } from '../../utils/helpFaqs';
import { isTicketActive } from '../../utils/support';

/** How many requests show here before "See all". */
const PREVIEW_COUNT = 3;

function FaqItem({
  faq,
  open,
  onToggle,
  last,
}: {
  faq: Faq;
  open: boolean;
  onToggle: () => void;
  last: boolean;
}) {
  const { colors, tints, spacing } = useTheme();
  return (
    <View
      style={{
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.border,
      }}
    >
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={faq.question}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.lg,
          backgroundColor: pressed ? tints.sunken : 'transparent',
        })}
      >
        <AppText weight={open ? '600' : '500'} style={{ flex: 1 }}>
          {faq.question}
        </AppText>
        <ChevronDown
          size={18}
          color={colors.textMuted}
          style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}
        />
      </Pressable>
      {open ? (
        <AppText
          variant="bodySm"
          tone="muted"
          style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md }}
        >
          {faq.answer}
        </AppText>
      ) : null}
    </View>
  );
}

/** Answers to common questions, the shopper's requests, and ways to reach the store. */
export function HelpCenterScreen() {
  const { colors, store, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const pop = useNavStore(s => s.pop);
  const push = useNavStore(s => s.push);
  const { tickets, status, load } = useSupportStore();
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const groups = useMemo(() => buildFaqs(store), [store]);
  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      q
        ? groups
            .map(g => ({
              ...g,
              items: g.items.filter(
                f =>
                  f.question.toLowerCase().includes(q) ||
                  f.answer.toLowerCase().includes(q),
              ),
            }))
            .filter(g => g.items.length > 0)
        : groups,
    [groups, q],
  );

  const active = tickets.filter(t => isTicketActive(t.status)).length;
  const groupLabel = (text: string) => (
    <AppText
      weight="700"
      tone="muted"
      style={{ fontSize: 11, lineHeight: 15, letterSpacing: 1, marginLeft: spacing.xs }}
    >
      {text.toUpperCase()}
    </AppText>
  );

  return (
    <AppScreen
      scroll
      onRefresh={load}
      header={<ScreenHeader title="Help center" subtitle="We usually reply within a day" onBack={pop} />}
      contentContainerStyle={{ gap: spacing.md, paddingBottom: insets.bottom + spacing.xl }}
    >
      <AppCard style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <IconTile icon={Headset} size={44} />
          <View style={{ flex: 1 }}>
            <AppText variant="h3">Need a hand?</AppText>
            <AppText variant="bodySm" tone="muted">
              Send us a request and our team will reply right here in the app.
            </AppText>
          </View>
        </View>
        <AppButton
          label="Contact support"
          icon={MessagesSquare}
          fullWidth
          onPress={() => push({ name: 'supportForm' })}
        />
      </AppCard>

      {tickets.length > 0 ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            {groupLabel(active > 0 ? `Your requests · ${active} open` : 'Your requests')}
            {tickets.length > PREVIEW_COUNT ? (
              <Pressable
                onPress={() => push({ name: 'supportTickets' })}
                accessibilityRole="button"
                hitSlop={8}
              >
                <AppText variant="bodySm" weight="600" style={{ color: colors.primary }}>
                  See all {tickets.length}
                </AppText>
              </Pressable>
            ) : null}
          </View>
          {tickets.slice(0, PREVIEW_COUNT).map(ticket => (
            <TicketRow
              key={ticket._id}
              ticket={ticket}
              onPress={() => push({ name: 'supportTicket', ticketId: ticket._id })}
            />
          ))}
        </>
      ) : status === 'error' ? (
        <AppText variant="bodySm" tone="muted" align="center">
          Your earlier requests could not be loaded. Pull down to try again.
        </AppText>
      ) : null}

      {groupLabel('Common questions')}
      <AppInput
        icon={Search}
        placeholder="Search help topics"
        value={query}
        onChangeText={setQuery}
        returnKeyType="search"
        containerStyle={{ marginBottom: 0 }}
      />
      {filtered.length === 0 ? (
        <AppCard style={{ gap: spacing.sm }}>
          <AppText weight="600">No answers match "{query.trim()}"</AppText>
          <AppText variant="bodySm" tone="muted">
            Ask us directly and we will help.
          </AppText>
          <AppButton
            label="Ask our team"
            variant="outline"
            onPress={() => push({ name: 'supportForm' })}
          />
        </AppCard>
      ) : (
        filtered.map(group => (
          <View key={group.title} style={{ gap: spacing.sm }}>
            <AppText variant="bodySm" weight="600" style={{ marginLeft: spacing.xs }}>
              {group.title}
            </AppText>
            <AppCard padded={false} style={{ overflow: 'hidden' }}>
              {group.items.map((faq, i) => (
                <FaqItem
                  key={faq.id}
                  faq={faq}
                  open={openId === faq.id}
                  onToggle={() => setOpenId(id => (id === faq.id ? null : faq.id))}
                  last={i === group.items.length - 1}
                />
              ))}
            </AppCard>
          </View>
        ))
      )}

      {store?.supportEmail || store?.supportPhone ? (
        <>
          {groupLabel('Other ways to reach us')}
          <AppCard padded={false} style={{ overflow: 'hidden' }}>
            {store.supportEmail ? (
              <ListRow
                icon={Mail}
                title="Email support"
                subtitle={store.supportEmail}
                last={!store.supportPhone}
                onPress={() => {
                  Linking.openURL(`mailto:${store.supportEmail}`).catch(() =>
                    toast.info(`Email us at ${store.supportEmail}`),
                  );
                }}
              />
            ) : null}
            {store.supportPhone ? (
              <ListRow
                icon={Phone}
                title="Call support"
                subtitle={store.supportPhone}
                last
                onPress={() => {
                  Linking.openURL(`tel:${store.supportPhone}`).catch(() =>
                    toast.info(`Call us on ${store.supportPhone}`),
                  );
                }}
              />
            ) : null}
          </AppCard>
        </>
      ) : null}

      {tickets.length > 0 ? (
        <AppText variant="caption" tone="muted" align="center">
          {plural(tickets.length, 'request')} sent from this account
        </AppText>
      ) : null}
    </AppScreen>
  );
}
