import { ENV } from '@/lib/env';
import { FALLBACK_PRODUCT_IMAGE } from './mock-db';
import type {
  Category,
  Order,
  Product,
  ProductReview,
  User,
} from '@/types/entities';
import type { FulfillmentStatus, OrderStatus, PaymentStatus, UserRole } from '@/types/enums';

function resolveAssetUrl(url?: string | null): string {
  if (!url) return FALLBACK_PRODUCT_IMAGE;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const backendOrigin = ENV.API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  return `${backendOrigin}${url.startsWith('/') ? '' : '/'}${url}`;
}

export interface BackendUser {
  id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

export function mapBackendUser(u: BackendUser): User {
  return {
    id: String(u.id),
    fullName: u.full_name,
    email: u.email,
    phone: u.phone ?? undefined,
    role: (u.role as UserRole) ?? 'CUSTOMER',
    isVerified: true,
    status: u.is_active ? 'ACTIVE' : 'SUSPENDED',
    createdAt: u.created_at,
  };
}

export interface BackendCategory {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  is_active: boolean;
  product_count?: number;
}

export function mapBackendCategory(c: BackendCategory): Category {
  return {
    id: String(c.id),
    slug: c.slug,
    name: c.name,
    description: c.description ?? '',
    imageUrl: resolveAssetUrl(c.image),
    productCount: c.product_count ?? 0,
    isActive: c.is_active,
  };
}

export interface BackendProduct {
  id: number;
  name: string;
  slug: string;
  description: string;
  short_description?: string | null;
  sku: string;
  category_id: number;
  category_name?: string | null;
  category_slug?: string | null;
  price: number | string;
  discount_price?: number | string | null;
  metal_type: string;
  purity: string;
  weight?: number | string | null;
  stock_quantity: number;
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_active: boolean;
  images: { id: number; image_url: string; is_primary: boolean }[];
  variants: {
    id: number;
    variant_name: string;
    variant_value: string;
    additional_price: number | string;
    stock_quantity: number;
  }[];
  created_at: string;
}

export function mapBackendProduct(p: BackendProduct): Product {
  const base = Number(p.price);
  const disc = p.discount_price !== null && p.discount_price !== undefined ? Number(p.discount_price) : null;
  const effectivePrice = disc !== null && disc < base ? disc : base;
  const compareAt = disc !== null && disc < base ? base : undefined;

  const tags: Product['tags'] = [];
  if (p.is_featured) tags.push('featured');
  if (p.is_best_seller) tags.push('best-seller');
  if (p.is_new_arrival) tags.push('new-arrival');
  if (p.is_featured || p.is_best_seller) tags.push('trending');

  const mappedVariants =
    p.variants && p.variants.length > 0
      ? p.variants.map((v) => ({
          id: String(v.id),
          productId: String(p.id),
          sku: `${p.sku}-${v.id}`,
          name: `${v.variant_name}: ${v.variant_value}`,
          attributes: { [v.variant_name]: v.variant_value },
          price: effectivePrice + Number(v.additional_price ?? 0),
          compareAtPrice: compareAt,
          stockQuantity: v.stock_quantity,
          lowStockThreshold: 5,
          isActive: true,
        }))
      : [
          {
            id: `prod-${p.id}-default`,
            productId: String(p.id),
            sku: p.sku,
            name: `${p.purity} ${p.metal_type}`,
            attributes: { Purity: p.purity, Metal: p.metal_type },
            price: effectivePrice,
            compareAtPrice: compareAt,
            stockQuantity: p.stock_quantity,
            lowStockThreshold: 5,
            isActive: p.is_active,
          },
        ];

  return {
    id: String(p.id),
    slug: p.slug,
    name: p.name,
    shortDescription: p.short_description ?? p.description.slice(0, 140),
    description: p.description,
    categoryId: String(p.category_id),
    categoryName: p.category_name ?? 'Collection',
    categorySlug: p.category_slug ?? String(p.category_id),
    brandId: 'brand-1',
    brandName: 'Aurelia Atelier',
    basePrice: effectivePrice,
    compareAtPrice: compareAt,
    currency: 'INR',
    ratingAverage: 4.8,
    reviewCount: 0,
    status: p.is_active ? 'ACTIVE' : 'DRAFT',
    tags,
    images:
      p.images && p.images.length > 0
        ? p.images.map((img) => ({
            id: String(img.id),
            url: resolveAssetUrl(img.image_url),
            alt: p.name,
            isPrimary: img.is_primary,
          }))
        : [{ id: 'fallback', url: FALLBACK_PRODUCT_IMAGE, alt: p.name, isPrimary: true }],
    variants: mappedVariants,
    specifications: {
      Metal: p.metal_type,
      Purity: p.purity,
      ...(p.weight ? { Weight: `${p.weight} g` } : {}),
      SKU: p.sku,
    },
    createdAt: p.created_at,
  };
}

export interface BackendOrder {
  id: number;
  order_number: string;
  user_id?: number | null;
  customer_name: string;
  email: string;
  phone: string;
  shipping_address: string;
  city: string;
  state: string;
  postal_code: string;
  subtotal: number | string;
  discount: number | string;
  shipping_charge: number | string;
  total_amount: number | string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  items: {
    id: number;
    product_id: number;
    product_name: string;
    product_sku: string;
    quantity: number;
    unit_price: number | string;
    total_price: number | string;
  }[];
  created_at: string;
  updated_at: string;
}

export function mapBackendOrder(o: BackendOrder): Order {
  const statusMap: Record<string, OrderStatus> = {
    Pending: 'PENDING',
    Confirmed: 'CONFIRMED',
    Processing: 'PROCESSING',
    Shipped: 'SHIPPED',
    Delivered: 'DELIVERED',
    Cancelled: 'CANCELLED',
  };
  const payMap: Record<string, PaymentStatus> = {
    Pending: 'PENDING',
    Paid: 'PAID',
    Failed: 'FAILED',
    Refunded: 'REFUNDED',
  };
  const fulfillMap: Record<string, FulfillmentStatus> = {
    Pending: 'UNFULFILLED',
    Confirmed: 'UNFULFILLED',
    Processing: 'PACKED',
    Shipped: 'IN_TRANSIT',
    Delivered: 'DELIVERED',
    Cancelled: 'UNFULFILLED',
  };

  return {
    id: String(o.id),
    orderNumber: o.order_number,
    userId: o.user_id ? String(o.user_id) : 'guest',
    customerName: o.customer_name,
    customerEmail: o.email,
    status: statusMap[o.order_status] ?? 'PENDING',
    paymentStatus: payMap[o.payment_status] ?? 'PENDING',
    fulfillmentStatus: fulfillMap[o.order_status] ?? 'UNFULFILLED',
    paymentMethod: o.payment_method === 'Cash on Delivery' ? 'COD' : 'RAZORPAY',
    shippingAddress: {
      id: 'order-addr',
      fullName: o.customer_name,
      phone: o.phone,
      label: 'Shipping',
      line1: o.shipping_address,
      city: o.city,
      state: o.state,
      postalCode: o.postal_code,
      country: 'India',
      isDefault: true,
    },
    shippingMethodName: Number(o.shipping_charge) === 0 ? 'Free Insured Courier' : 'Standard Courier',
    subtotal: Number(o.subtotal),
    discountAmount: Number(o.discount),
    shippingAmount: Number(o.shipping_charge),
    taxAmount: 0,
    grandTotal: Number(o.total_amount),
    items: o.items.map((i) => ({
      id: String(i.id),
      productId: String(i.product_id),
      productName: i.product_name,
      variantName: i.product_sku,
      sku: i.product_sku,
      imageUrl: FALLBACK_PRODUCT_IMAGE,
      unitPrice: Number(i.unit_price),
      quantity: i.quantity,
      lineTotal: Number(i.total_price),
    })),
    timeline: [
      {
        id: 'tl-created',
        status: o.order_status.toUpperCase(),
        note: `Current order status: ${o.order_status} (Payment: ${o.payment_status})`,
        timestamp: o.updated_at || o.created_at,
      },
    ],
    createdAt: o.created_at,
  };
}

export interface BackendReview {
  id: number;
  product_id: number;
  user_id?: number | null;
  customer_name: string;
  rating: number;
  comment: string;
  is_approved: boolean;
  created_at: string;
}

export function mapBackendReview(r: BackendReview): ProductReview {
  return {
    id: String(r.id),
    productId: String(r.product_id),
    userId: r.user_id ? String(r.user_id) : 'guest',
    authorName: r.customer_name,
    rating: r.rating,
    title: `Rated ${r.rating} out of 5`,
    comment: r.comment,
    isVerifiedPurchase: true,
    status: r.is_approved ? 'APPROVED' : 'PENDING',
    createdAt: r.created_at,
  };
}
