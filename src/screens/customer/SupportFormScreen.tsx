import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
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
import { useOrdersStore } from '../../stores/useOrdersStore';
import { useSupportStore } from '../../stores/useSupportStore';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { SupportCategory } from '../../types/platform';
import { errorMessage } from '../../utils/errors';
import { formatDate } from '../../utils/format';
import { ORDER_TOPICS, SUPPORT_CATEGORIES } from '../../utils/support';

/** Orders offered for linking; older ones can still be named in the message. */
const RECENT_ORDERS = 8;

// Same limits the server enforces.
const SUBJECT_MIN = 4;
const MESSAGE_MIN = 2;

export function SupportFormScreen({
  orderId: initialOrderId,
  category: initialCategory,
}: {
  orderId?: string;
  category?: SupportCategory;
}) {
  const { colors, spacing } = useTheme();
  const pop = useNavStore(s => s.pop);
  const push = useNavStore(s => s.push);
  const orders = useOrdersStore(s => s.orders);
  const loadOrders = useOrdersStore(s => s.load);
  const create = useSupportStore(s => s.create);

  const linkedOrder = orders.find(o => o._id === initialOrderId);
  const [category, setCategory] = useState<SupportCategory>(
    initialCategory ?? (initialOrderId ? 'order' : 'other'),
  );
  const [orderId, setOrderId] = useState<string | undefined>(initialOrderId);
  const [subject, setSubject] = useState(
    linkedOrder ? `Help with order ${linkedOrder.orderNumber}` : '',
  );
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<{ subject?: string; message?: string }>({});
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (orders.length === 0) void loadOrders();
  }, [orders.length, loadOrders]);

  const recent = useMemo(() => {
    const list = orders.slice(0, RECENT_ORDERS);
    // An order opened from further down the history must still be pickable.
    return linkedOrder && !list.includes(linkedOrder) ? [linkedOrder, ...list] : list;
  }, [orders, linkedOrder]);
  const showOrders = ORDER_TOPICS.includes(category) && recent.length > 0;

  async function submit() {
    const found: typeof errors = {};
    if (subject.trim().length < SUBJECT_MIN) found.subject = 'Give your request a short title';
    if (message.trim().length < MESSAGE_MIN) found.message = 'Tell us what happened';
    if (found.subject || found.message) {
      setErrors(found);
      return;
    }
    setSending(true);
    try {
      const ticket = await create({
        subject: subject.trim(),
        category,
        orderId: showOrders ? orderId : undefined,
        message: message.trim(),
      });
      toast.success(`Request ${ticket.ticketNumber} sent`);
      pop();
      push({ name: 'supportTicket', ticketId: ticket._id });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <AppScreen
      scroll
      header={<ScreenHeader title="Contact support" onBack={pop} />}
      footer={
        <StickyFooter>
          <AppButton
            label="Send request"
            size="lg"
            loading={sending}
            onPress={() => void submit()}
            style={{ flex: 1 }}
          />
        </StickyFooter>
      }
      style={{ backgroundColor: colors.surface }}
    >
      <AppText variant="bodySm" weight="600" style={{ marginBottom: spacing.sm }}>
        What do you need help with?
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.sm,
          marginBottom: spacing.lg,
        }}
      >
        {SUPPORT_CATEGORIES.map(c => (
          <Chip
            key={c.value}
            label={c.label}
            selected={category === c.value}
            onPress={() => setCategory(c.value)}
          />
        ))}
      </View>

      {showOrders ? (
        <View style={{ marginBottom: spacing.lg }}>
          <AppText variant="bodySm" weight="600" style={{ marginBottom: spacing.sm }}>
            Which order? (optional)
          </AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm }}
          >
            {recent.map(order => (
              <Chip
                key={order._id}
                label={`${order.orderNumber} · ${formatDate(order.createdAt)}`}
                selected={orderId === order._id}
                onPress={() => setOrderId(id => (id === order._id ? undefined : order._id))}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <AppInput
        label="Subject"
        placeholder="e.g. My parcel hasn't arrived"
        value={subject}
        maxLength={140}
        onChangeText={value => {
          setSubject(value);
          setErrors(e => ({ ...e, subject: undefined }));
        }}
        error={errors.subject}
      />
      <AppInput
        label="Message"
        placeholder="Tell us what happened. Include anything that will help us sort it quickly."
        value={message}
        maxLength={4000}
        multiline
        textAlignVertical="top"
        style={{ minHeight: 140 }}
        onChangeText={value => {
          setMessage(value);
          setErrors(e => ({ ...e, message: undefined }));
        }}
        error={errors.message}
        hint="Our team replies in the app. You'll get a notification."
      />
    </AppScreen>
  );
}
