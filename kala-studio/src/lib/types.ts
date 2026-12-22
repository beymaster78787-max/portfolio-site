export type SizeCode = string;

export const ALL_SIZES: string[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export type SilhouetteType = string;
export const DEFAULT_SILHOUETTES: string[] = [
  'Slip',
  'Wrap',
  'A-Line',
  'Linen Midi',
  'Festive',
];

export type FabricCategory = string;
export const DEFAULT_FABRICS: string[] = [
  'Handloom Cotton',
  'Kala Cotton',
  'Pure Linen',
  'Silk-Linen',
  'Chanderi Silk-Cotton',
];

export type OccasionType = string;
export const DEFAULT_OCCASIONS: string[] = [
  'Everyday',
  'Workwear',
  'Travel & Weekend',
  'Intimate Festive',
];

export type DressLength = string;
export const DEFAULT_LENGTHS: string[] = ['Midi', 'Mid-Calf', 'Ankle-Length'];

export interface ProductImage {
  url: string;
  label: string;
}

export interface ColorSwatch {
  name: string;
  hex: string;
  productSlug?: string;
  images?: ProductImage[];
}

export interface SizeVariant {
  size: SizeCode;
  sku: string;
  stock: number;
}

export interface BuyerFitNote {
  id: string;
  author: string;
  city: string;
  height: string;
  sizeBought: SizeCode;
  fitVerdict: 'Runs Small' | 'True to Size' | 'Runs Large';
  comment: string;
  date: string;
}

export interface FitFeedbackSummary {
  runsSmallPct: number;
  trueToSizePct: number;
  runsLargePct: number;
  reviewCount: number;
  summaryNote: string;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  price: number;
  compareAtPrice?: number;
  silhouette: SilhouetteType;
  fabric: string;
  fabricCategory: FabricCategory;
  occasion: OccasionType;
  length: DressLength;
  primaryColorName: string;
  primaryColorHex: string;
  colorSwatches: ColorSwatch[];
  images: ProductImage[];
  shortSpecs: string;
  description: string;
  garmentDetails: string[];
  modelFitNote: string;
  fabricAndCare: string[];
  fitFeedback: FitFeedbackSummary;
  buyerNotes: BuyerFitNote[];
  sizes: SizeVariant[];
  featured: boolean;
  isNew: boolean;
  active: boolean;
  soldCount: number;
  createdAt: string;
}

export type PaymentMode = 'UPI' | 'Card' | 'Netbanking / Other' | 'COD';
export type PaymentStatus = 'Paid' | 'COD Pending' | 'Refunded' | 'Failed';
export type FulfillmentStatus =
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'NDR'
  | 'Cancelled'
  | 'Returned';

export const FULFILLMENT_STATUSES: FulfillmentStatus[] = [
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'NDR',
  'Cancelled',
  'Returned',
];

export interface OrderItem {
  productId: string;
  productSlug: string;
  title: string;
  colorName: string;
  colorHex: string;
  size: SizeCode;
  sku: string;
  price: number;
  quantity: number;
  thumbnail: string;
}

export interface DeliveryAddress {
  fullName: string;
  phone: string;
  email: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface ShippingTracking {
  courierName: string;
  awbNumber: string;
  trackingUrl: string;
  shippedAt?: string;
  deliveredAt?: string;
  ndrReason?: string;
}

export interface OrderTimelineEvent {
  status: string;
  timestamp: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  customerId: string;
  items: OrderItem[];
  address: DeliveryAddress;
  customerNote?: string;
  adminNote?: string;
  paymentMode: PaymentMode;
  paymentStatus: PaymentStatus;
  paymentReferenceId: string;
  fulfillmentStatus: FulfillmentStatus;
  subtotal: number;
  shippingFee: number;
  codFee: number;
  discountCode?: string;
  discountAmount: number;
  total: number;
  tracking: ShippingTracking;
  timeline: OrderTimelineEvent[];
}

export type ReturnRequestType = 'Size Exchange' | 'Return';
export type ReturnRequestStatus =
  | 'Pending Review'
  | 'Approved - Pickup Scheduled'
  | 'Exchange Dispatched'
  | 'Completed / Refunded'
  | 'Declined';

export interface ReturnExchangeRequest {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  itemTitle: string;
  sku: string;
  originalSize: SizeCode;
  requestedSize?: SizeCode;
  type: ReturnRequestType;
  reason: string;
  status: ReturnRequestStatus;
  resolutionNote?: string;
  restocked: boolean;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  pincode: string;
  addressLine1: string;
  totalOrders: number;
  totalSpent: number;
  preferredSize?: SizeCode;
  notes?: string;
  firstOrderAt: string;
  lastOrderAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'flat';
  value: number;
  minOrderAmount: number;
  description: string;
  active: boolean;
  usageCount: number;
}

export interface SilhouetteCardConfig {
  id: string;
  name: SilhouetteType;
  label: string;
  subtitle: string;
  image: string;
  visible: boolean;
}

export interface SizeChartRow {
  size: SizeCode;
  ukSize: string;
  bustIn: number;
  waistIn: number;
  hipIn: number;
  midiLengthIn: number;
  maxiLengthIn: number;
}

export interface ContentSection {
  heading: string;
  body: string;
}

export interface StoreSettings {
  storeName: string;
  wordmark: string;
  tagline: string;
  currencySymbol: string;
  currencyCode: string;
  supportEmail: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  instagramHandle: string;
  studioAddress: string;
  dispatchHoursNote: string;
  lowStockThreshold: number;

  announcement: {
    enabled: boolean;
    text: string;
    linkText: string;
    linkHref: string;
  };

  hero: {
    image: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaText: string;
    ctaHref: string;
    overlayPercent?: number;
  };

  footer?: {
    heading: string;
    text: string;
    bottomNote: string;
  };

  silhouettes: SilhouetteCardConfig[];

  brandStoryBlock: {
    image: string;
    imageCaption: string;
    eyebrow: string;
    heading: string;
    paragraph1: string;
    paragraph2: string;
    ctaText: string;
    ctaHref: string;
  };

  sizeChart: SizeChartRow[];
  sizeGuideNote: string;

  shippingAndPayments: {
    freeShippingThreshold: number;
    standardShippingFee: number;
    codEnabled: boolean;
    codFee: number;
    codMaxAmount: number;
    upiEnabled: boolean;
    cardEnabled: boolean;
    otherOnlineEnabled?: boolean;
    merchantUpiId?: string;
    razorpayKeyIdPlaceholder: string;
    gstPercentage: number;
    expressMetroPrefixes: string[];
    unserviceablePincodes: string[];
    exchangeWindowDays: number;
  };

  pages: {
    ourStory: {
      eyebrow: string;
      title: string;
      lead: string;
      heroImage: string;
      sections: ContentSection[];
      atelierAddressNote: string;
    };
    sizeAndCare: {
      eyebrow: string;
      title: string;
      lead: string;
      careGuides: Array<{ fabric: string; instructions: string }>;
    };
    shippingAndReturns: {
      eyebrow: string;
      title: string;
      lead: string;
      sections: ContentSection[];
    };
    contact: {
      eyebrow: string;
      title: string;
      lead: string;
      hours: string;
      appointmentNote: string;
    };
  };
}

export type HelpdeskTicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export interface HelpdeskTicket {
  id: string;
  ticketNumber: string;
  name: string;
  email: string;
  phone: string;
  orderNumber?: string;
  subject: string;
  message: string;
  status: HelpdeskTicketStatus;
  adminNote?: string;
  replyText?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface KalaDatabase {
  settings: StoreSettings;
  products: Product[];
  orders: Order[];
  returnRequests: ReturnExchangeRequest[];
  customers: Customer[];
  coupons: Coupon[];
  helpdeskTickets?: HelpdeskTicket[];
}
