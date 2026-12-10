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
  currency: string;
  currencySymbol: string;
  timezone: string;
  locale: string;
  featureFlags: {
    reviews: boolean;
    coupons: boolean;
    inventoryAlerts: boolean;
    codEnabled: boolean;
    stripeEnabled: boolean;
    razorpayEnabled: boolean;
  };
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

export interface ProductVariant {
  sku: string;
  title: string;
  price: number;
  compareAtPrice?: number;
  stockQty: number;
  lowStockThreshold: number;
  barcode?: string;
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
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export interface Order {
  _id: string;
  orderNumber: string;
  customer?: { name: string; email: string };
  items: Array<{
    sku: string;
    title: string;
    quantity: number;
    subtotal: number;
  }>;
  pricing: { grandTotal: number };
  shippingAddress: {
    name: string;
    line1: string;
    city: string;
    state: string;
    postalCode: string;
  };
  fulfillment: {
    carrier?: string;
    trackingNumber?: string;
  };
  status: OrderStatus;
}
