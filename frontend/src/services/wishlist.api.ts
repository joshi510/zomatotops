import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import type { ApiResponse } from '@/types/api';
import type { Product } from '@/types/entities';
import { delay, mockDb } from './mock-db';

export const wishlistApi = {
  async getProductsByIds(ids: string[]): Promise<Product[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<ApiResponse<Product[]>>('/wishlist');
      return data.data;
    }
    await delay(140);
    return mockDb.products.filter((p) => ids.includes(p.id));
  },
};
