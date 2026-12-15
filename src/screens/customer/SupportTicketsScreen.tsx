import { MessagesSquare, Plus } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TicketRow } from '../../components/support/TicketRow';
import {
  AppScreen,
  EmptyState,
  ErrorState,
  IconButton,
  ScreenHeader,
  SkeletonList,
} from '../../components/ui';
import { useNavStore } from '../../navigation/useNavStore';
import { useSupportStore } from '../../stores/useSupportStore';
import { useTheme } from '../../theme/ThemeProvider';

/** Every request this shopper has sent, newest activity first. */
export function SupportTicketsScreen() {
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const pop = useNavStore(s => s.pop);
  const push = useNavStore(s => s.push);
  const { tickets, status, load } = useSupportStore();

  useEffect(() => {
    void load();
  }, [load]);

  function body() {
    if (status === 'error' && tickets.length === 0) {
      return <ErrorState onRetry={() => void load()} />;
    }
    if (status !== 'ready' && tickets.length === 0) return <SkeletonList />;
    if (tickets.length === 0) {
      return (
        <EmptyState
          icon={MessagesSquare}
          title="No requests yet"
          message="When you contact support, the conversation shows up here."
          actionLabel="Contact support"
          onAction={() => push({ name: 'supportForm' })}
        />
      );
    }
    return tickets.map(ticket => (
      <TicketRow
        key={ticket._id}
        ticket={ticket}
        onPress={() => push({ name: 'supportTicket', ticketId: ticket._id })}
      />
    ));
  }

  return (
    <AppScreen
      scroll
      onRefresh={load}
      header={
        <ScreenHeader
          title="Your requests"
          onBack={pop}
          right={
            <IconButton
              icon={Plus}
              label="New request"
              onPress={() => push({ name: 'supportForm' })}
            />
          }
        />
      }
      contentContainerStyle={{ gap: spacing.md, paddingBottom: insets.bottom + spacing.lg }}
    >
      {body()}
    </AppScreen>
  );
}
