import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import type { PaginatedResponse } from '@/types/api';
import type { Product, ProductReview } from '@/types/entities';
import { computeDiscountPercent } from '@/utils/format';
import {
  mapBackendProduct,
  mapBackendReview,
  type BackendProduct,
  type BackendReview,
} from './mappers';
import { delay, mockDb } from './mock-db';

export interface ProductListParams {
  q?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStockOnly?: boolean;
  sort?: 'featured' | 'price-asc' | 'price-desc' | 'newest' | 'rating' | 'discount';
  page?: number;
  pageSize?: number;
  tag?: 'trending' | 'best-seller' | 'new-arrival' | 'featured';
}

export const productsApi = {
  async list(params: ProductListParams = {}): Promise<PaginatedResponse<Product>> {
    if (!ENV.USE_MOCK_API) {
      const sortMap: Record<string, string> = {
        featured: 'featured',
        'price-asc': 'price_asc',
        'price-desc': 'price_desc',
        newest: 'newest',
      };
      const { data } = await axiosClient.get<{
        items: BackendProduct[];
        total: number;
        page: number;
        page_size: number;
        total_pages: number;
      }>('/products', {
        params: {
          q: params.q,
          category: params.category,
          min_price: params.minPrice,
          max_price: params.maxPrice,
          featured: params.tag === 'featured' ? true : undefined,
          best_seller: params.tag === 'best-seller' ? true : undefined,
          new_arrival: params.tag === 'new-arrival' ? true : undefined,
          in_stock_only: params.inStockOnly ?? false,
          sort: sortMap[params.sort ?? 'featured'] ?? 'featured',
          page: params.page ?? 1,
          page_size: params.pageSize ?? 9,
        },
      });
      return {
        items: data.items.map(mapBackendProduct),
        total: data.total,
        page: data.page,
        pageSize: data.page_size,
        totalPages: data.total_pages,
      };
    }

    await delay(180);
    const {
      q,
      category,
      brand,
      minPrice,
      maxPrice,
      minRating,
      inStockOnly,
      sort = 'featured',
      page = 1,
      pageSize = 9,
      tag,
    } = params;

    let list = mockDb.products.filter((p) => p.status === 'ACTIVE');

    if (q?.trim()) {
      const term = q.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.shortDescription.toLowerCase().includes(term) ||
          p.categoryName.toLowerCase().includes(term) ||
          p.brandName.toLowerCase().includes(term)
      );
    }

    if (category) {
      list = list.filter((p) => p.categorySlug === category || p.categoryId === category);
    }
    if (brand) {
      list = list.filter((p) => p.brandId === brand || p.brandName.toLowerCase() === brand.toLowerCase());
    }
    if (minPrice !== undefined) list = list.filter((p) => p.basePrice >= minPrice);
    if (maxPrice !== undefined) list = list.filter((p) => p.basePrice <= maxPrice);
    if (minRating !== undefined) list = list.filter((p) => p.ratingAverage >= minRating);
    if (inStockOnly) list = list.filter((p) => p.variants.some((v) => v.stockQuantity > 0));
    if (tag) list = list.filter((p) => p.tags.includes(tag));

    const sorted = [...list];
    switch (sort) {
      case 'price-asc':
        sorted.sort((a, b) => a.basePrice - b.basePrice);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.basePrice - a.basePrice);
        break;
      case 'newest':
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'rating':
        sorted.sort((a, b) => b.ratingAverage - a.ratingAverage);
        break;
      case 'discount':
        sorted.sort(
          (a, b) =>
            computeDiscountPercent(b.basePrice, b.compareAtPrice) -
            computeDiscountPercent(a.basePrice, a.compareAtPrice)
        );
        break;
      default:
        sorted.sort((a, b) => Number(b.tags.includes('featured')) - Number(a.tags.includes('featured')));
        break;
    }

    const total = sorted.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * pageSize;

    return {
      items: sorted.slice(start, start + pageSize),
      total,
      page: safePage,
      pageSize,
      totalPages,
    };
  },

  async getBySlug(slug: string): Promise<Product> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<BackendProduct>(`/products/slug/${slug}`);
      return mapBackendProduct(data);
    }
    await delay(160);
    const found = mockDb.products.find((p) => p.slug === slug);
    if (!found) throw new Error('Product not found.');
    return found;
  },

  async getRelated(productId: string): Promise<Product[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<{ items: BackendProduct[] }>('/products', {
        params: { page: 1, page_size: 4 },
      });
      return data.items.map(mapBackendProduct).filter((p) => p.id !== productId);
    }
    await delay(120);
    const current = mockDb.products.find((p) => p.id === productId);
    return mockDb.products
      .filter((p) => p.id !== productId && p.status === 'ACTIVE' && (!current || p.categoryId === current.categoryId))
      .slice(0, 4);
  },

  async getReviews(productId: string): Promise<ProductReview[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<BackendReview[]>(`/products/${productId}/reviews`);
      return data.map(mapBackendReview);
    }
    await delay(120);
    return mockDb.reviews.filter((r) => r.productId === productId && r.status === 'APPROVED');
  },

  async createReview(payload: {
    productId: string;
    userId: string;
    authorName: string;
    rating: number;
    title: string;
    comment: string;
  }): Promise<ProductReview> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.post<BackendReview>(
        `/products/${payload.productId}/reviews`,
        {
          customer_name: payload.authorName,
          rating: payload.rating,
          comment: payload.comment,
        }
      );
      return mapBackendReview(data);
    }
    await delay(200);
    const hasBought = mockDb.orders.some(
      (o) =>
        o.userId === payload.userId &&
        o.items.some((item) => item.productId === payload.productId)
    );
    const review: ProductReview = {
      id: `rev-${Date.now()}`,
      productId: payload.productId,
      userId: payload.userId,
      authorName: payload.authorName,
      rating: payload.rating,
      title: payload.title,
      comment: payload.comment,
      isVerifiedPurchase: hasBought,
      status: 'APPROVED',
      createdAt: new Date().toISOString(),
    };
    mockDb.reviews.unshift(review);
    return review;
  },
};
