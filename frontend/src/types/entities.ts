import type {
  CouponType,
  FulfillmentStatus,
  OrderStatus,
  PaymentStatus,
  ProductStatus,
  ReturnStatus,
  UserRole,
} from './enums';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  isVerified: boolean;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
}

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  parentId?: string | null;
  productCount: number;
  isActive: boolean;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  country: string;
  isActive: boolean;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  isPrimary: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  name: string;
  attributes: Record<string, string>;
  price: number;
  compareAtPrice?: number;
  stockQuantity: number;
  lowStockThreshold: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  brandId: string;
  brandName: string;
  basePrice: number;
  compareAtPrice?: number;
  currency: 'INR';
  ratingAverage: number;
  reviewCount: number;
  status: ProductStatus;
  tags: ('trending' | 'best-seller' | 'new-arrival' | 'featured')[];
  images: ProductImage[];
  variants: ProductVariant[];
  specifications: Record<string, string>;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  variantName: string;
  sku: string;
  imageUrl: string;
  unitPrice: number;
  compareAtPrice?: number;
  quantity: number;
  maxStock: number;
}

export interface Coupon {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  minOrderAmount: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
}

export interface CartSummary {
  items: CartItem[];
  subtotal: number;
  couponCode?: string | null;
  discountAmount: number;
  shippingEstimate: number;
  taxAmount: number;
  grandTotal: number;
}

export interface ShippingMethod {
  id: string;
  name: string;
  carrier: string;
  estimatedDays: string;
  cost: number;
  freeOverAmount?: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  variantName: string;
  sku: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderTimelineEvent {
  id: string;
  status: string;
  note: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  paymentMethod: 'RAZORPAY' | 'COD';
  shippingAddress: Address;
  shippingMethodName: string;
  trackingNumber?: string;
  carrier?: string;
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  grandTotal: number;
  couponCode?: string;
  items: OrderItem[];
  timeline: OrderTimelineEvent[];
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  provider: 'RAZORPAY' | 'COD';
  providerPaymentId?: string;
  amount: number;
  status: PaymentStatus;
  createdAt: string;
}

export interface ShipmentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  carrier: string;
  trackingNumber: string;
  status: FulfillmentStatus;
  estimatedDelivery: string;
  updatedAt: string;
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  reason: string;
  refundAmount: number;
  status: ReturnStatus;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  variantName: string;
  delta: number;
  reason: 'ORDER_CONFIRMED' | 'RESTOCK' | 'MANUAL_ADJUSTMENT' | 'RETURN_RESTOCK';
  actorName: string;
  createdAt: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaTo: string;
  imageUrl: string;
  placement: 'HERO' | 'PROMO';
  isActive: boolean;
}
