export interface ThemeColorTokens {
  primary: string;
  primaryForeground: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  success: string;
  warning: string;
  error: string;
}

export interface StoreTheme {
  branding: {
    logoLightUrl?: string;
    logoDarkUrl?: string;
    iconUrl?: string;
    faviconUrl?: string;
  };
  colors: {
    light: ThemeColorTokens;
    dark: ThemeColorTokens;
  };
  typography: {
    fontFamily: string;
    headingFontFamily: string;
  };
  radius: {
    sm: string;
    md: string;
    lg: string;
  };
  defaultMode: 'light' | 'dark' | 'system';
}

export interface StoreConfig {
  name: string;
  tagline?: string;
  supportEmail?: string;
  supportPhone?: string;
  currency: string;
  currencySymbol: string;
  timezone: string;
  locale: string;
  featureFlags: {
    reviews: boolean;
    coupons: boolean;
    inventoryAlerts: boolean;
    codEnabled: boolean;
    razorpayEnabled: boolean;
  };
  paymentConfig?: {
    razorpayKeyId?: string;
  };
  taxConfig?: {
    enabled: boolean;
    ratePercent: number;
    pricesIncludeTax: boolean;
  };
  shippingConfig?: {
    flatFee: number;
    /** Order value from which delivery is free. 0 means never. */
    freeAbove: number;
  };
}

export interface StoreBanner {
  _id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  imageUrl?: string;
  color: 'violet' | 'teal' | 'orange' | 'blue';
  linkType: 'none' | 'product' | 'category' | 'offers' | 'search';
  linkValue?: string;
  linkTitle: string;
}

export interface BootstrapPayload {
  store: StoreConfig;
  theme: StoreTheme;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: {
    id: string;
    name: string;
    slug: string;
    permissions: string[];
  };
}

export type CustomerGender = 'female' | 'male' | 'other' | 'unspecified';

/** The signed-in shopper's own details, from /storefront/profile. */
export interface CustomerProfile {
  name: string;
  email: string;
  phone: string;
  /** YYYY-MM-DD, or null when not given. */
  dateOfBirth: string | null;
  gender: CustomerGender | null;
  memberSince?: string;
  stats?: { ordersCount: number; totalSpent: number };
}

export interface ProductVariant {
  sku: string;
  title: string;
  price: number;
  compareAtPrice?: number;
  stockQty: number;
  lowStockThreshold: number;
  barcode?: string;
  imageUrl?: string;
  isActive?: boolean;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  imageUrl?: string;
}

export interface Product {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  categories?: Array<{ _id: string; name: string; slug: string }>;
  tags?: string[];
  images: string[];
  variants: ProductVariant[];
  status: 'draft' | 'active' | 'archived';
  createdAt?: string;
}

export interface CartItem {
  productId: string;
  title: string;
  sku: string;
  variantTitle: string;
  price: number;
  quantity: number;
  stockQty?: number;
  subtotal: number;
  imageUrl?: string;
}

export type PaymentMethod = 'cod' | 'razorpay';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export interface OrderItem {
  product?: string;
  sku: string;
  title: string;
  variantTitle?: string;
  price?: number;
  quantity: number;
  subtotal: number;
  imageUrl?: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  customer?: { name: string; email: string };
  items: OrderItem[];
  pricing: {
    subtotal?: number;
    discountTotal?: number;
    taxTotal?: number;
    shippingTotal?: number;
    grandTotal: number;
  };
  shippingAddress: {
    name: string;
    phone?: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country?: string;
  };
  payment?: {
    method: PaymentMethod;
    status: 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
    transactionId?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    failureReason?: string;
  };
  fulfillment: {
    carrier?: string;
    trackingNumber?: string;
  };
  status: OrderStatus;
  timeline?: Array<{ status: OrderStatus; note?: string; createdAt: string }>;
  createdAt?: string;
}

/** Saved on this device only: the API has no customer-facing address book. */
export interface SavedAddress {
  id: string;
  label: string;
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export type SupportTicketStatus =
  | 'open'
  | 'in_progress'
  | 'awaiting_customer'
  | 'resolved'
  | 'closed';

export type SupportCategory =
  | 'order'
  | 'delivery'
  | 'payment'
  | 'return'
  | 'product'
  | 'account'
  | 'other';

export interface SupportMessage {
  _id: string;
  author: 'customer' | 'staff';
  authorName: string;
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  _id: string;
  ticketNumber: string;
  subject: string;
  category: SupportCategory;
  orderId?: string;
  orderNumber?: string;
  status: SupportTicketStatus;
  /** The store replied and the shopper hasn't opened it yet. */
  unread: boolean;
  lastMessage: SupportMessage | null;
  /** Only on a single request, not in the list. */
  messages?: SupportMessage[];
  lastMessageAt: string;
  resolvedAt?: string;
  closedAt?: string;
  createdAt: string;
}
