import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import type { Banner, Brand, Category } from '@/types/entities';
import { mapBackendCategory, type BackendCategory } from './mappers';
import { delay, mockDb } from './mock-db';

export const categoriesApi = {
  async list(): Promise<Category[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<BackendCategory[]>('/categories');
      return data.map(mapBackendCategory);
    }
    await delay(120);
    return mockDb.categories.filter((c) => c.isActive);
  },

  async listBrands(): Promise<Brand[]> {
    await delay(100);
    return mockDb.brands.filter((b) => b.isActive);
  },

  async listBanners(): Promise<Banner[]> {
    await delay(100);
    return mockDb.banners.filter((b) => b.isActive);
  },
};
