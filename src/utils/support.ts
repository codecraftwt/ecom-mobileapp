import { BadgeTone } from '../components/ui';
import { SupportCategory, SupportTicketStatus } from '../types/platform';

export const TICKET_STATUS: Record<SupportTicketStatus, { label: string; tone: BadgeTone }> = {
  open: { label: 'Received', tone: 'warning' },
  in_progress: { label: 'Being looked at', tone: 'primary' },
  awaiting_customer: { label: 'Replied', tone: 'success' },
  resolved: { label: 'Resolved', tone: 'neutral' },
  closed: { label: 'Closed', tone: 'neutral' },
};

export const SUPPORT_CATEGORIES: Array<{ value: SupportCategory; label: string }> = [
  { value: 'order', label: 'An order' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'payment', label: 'Payment or refund' },
  { value: 'return', label: 'Return or exchange' },
  { value: 'product', label: 'A product' },
  { value: 'account', label: 'My account' },
  { value: 'other', label: 'Something else' },
];

/** Topics where linking an order helps the team find it. */
export const ORDER_TOPICS: SupportCategory[] = ['order', 'delivery', 'payment', 'return'];

export function isTicketActive(status: SupportTicketStatus): boolean {
  return status !== 'resolved' && status !== 'closed';
}
