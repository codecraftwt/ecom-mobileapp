import { StoreConfig } from '../types/platform';
import { formatMoney } from './format';

export interface Faq {
  id: string;
  question: string;
  answer: string;
}

export interface FaqGroup {
  title: string;
  items: Faq[];
}

/** Answers follow the store's own settings, so they stay true when those change. */
export function buildFaqs(store: StoreConfig | null): FaqGroup[] {
  const shipping = store?.shippingConfig;
  const flags = store?.featureFlags;

  const deliveryFee = !shipping?.flatFee
    ? 'Delivery is free on every order.'
    : shipping.freeAbove > 0
    ? `Delivery costs ${formatMoney(shipping.flatFee, store)}, and is free on orders of ${formatMoney(
        shipping.freeAbove,
        store,
      )} or more.`
    : `Delivery costs ${formatMoney(shipping.flatFee, store)} per order.`;

  const methods = [
    flags?.razorpayEnabled ? 'UPI, cards, net banking and wallets' : null,
    flags?.codEnabled ? 'cash on delivery' : null,
  ].filter(Boolean);
  const payment =
    methods.length > 0
      ? `You can pay with ${methods.join(' or ')}. Pick one at checkout.`
      : 'The payment options open to you are shown at checkout.';

  return [
    {
      title: 'Orders and delivery',
      items: [
        {
          id: 'track',
          question: 'Where is my order?',
          answer:
            'Open Account, then Your orders, and tap the order. Every step from confirmation to delivery is shown there, and you get a notification as it moves along.',
        },
        { id: 'fee', question: 'How much is delivery?', answer: deliveryFee },
        {
          id: 'cancel',
          question: 'Can I cancel my order?',
          answer:
            'Orders that have not been shipped yet can be cancelled. Raise a request from the order with "Get help with this order" and our team will take care of it.',
        },
        {
          id: 'address',
          question: 'Can I change the delivery address?',
          answer:
            'Until the order is shipped, yes. Send us a request with the new address and we will update it.',
        },
      ],
    },
    {
      title: 'Payments and refunds',
      items: [
        { id: 'methods', question: 'How can I pay?', answer: payment },
        {
          id: 'failed',
          question: 'My payment failed but money was taken',
          answer:
            'Failed payments are usually returned to your account by your bank within 5 to 7 working days. If it does not show up, send us a request with the order number.',
        },
        {
          id: 'refund',
          question: 'When will I get my refund?',
          answer:
            'Once we approve a refund it goes back the way you paid. Banks usually take 5 to 7 working days to show it.',
        },
      ],
    },
    {
      title: 'Returns and exchanges',
      items: [
        {
          id: 'return',
          question: 'How do I return an item?',
          answer:
            'Open the order and tap "Get help with this order", then choose "Return or exchange". Tell us which item and why, and we will arrange the pickup.',
        },
        {
          id: 'damaged',
          question: 'I received a damaged or wrong item',
          answer:
            'Sorry about that. Send us a request from the order within a few days of delivery, and include what went wrong so we can fix it quickly.',
        },
      ],
    },
    {
      title: 'Your account',
      items: [
        {
          id: 'password',
          question: 'How do I change my password?',
          answer: 'Go to Account, then Change password.',
        },
        {
          id: 'details',
          question: 'How do I update my mobile number or name?',
          answer: 'Go to Account and tap Edit profile.',
        },
      ],
    },
  ];
}
