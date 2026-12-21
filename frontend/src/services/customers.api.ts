import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import type { ApiResponse } from '@/types/api';
import type { Address, User } from '@/types/entities';
import { delay, mockDb } from './mock-db';

export const customersApi = {
  async updateProfile(payload: { fullName: string; phone: string }): Promise<Partial<User>> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.patch<ApiResponse<User>>('/customers/me', payload);
      return data.data;
    }
    await delay(200);
    return payload;
  },

  async changePassword(_payload: { currentPassword: string; newPassword: string }): Promise<{ message: string }> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.post<ApiResponse<{ message: string }>>(
        '/customers/me/change-password',
        _payload
      );
      return data.data;
    }
    await delay(220);
    return { message: 'Password updated successfully.' };
  },

  async listAddresses(): Promise<Address[]> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.get<ApiResponse<Address[]>>('/customers/me/addresses');
      return data.data;
    }
    await delay(140);
    return [...mockDb.addresses];
  },

  async createAddress(payload: Omit<Address, 'id'>): Promise<Address> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.post<ApiResponse<Address>>(
        '/customers/me/addresses',
        payload
      );
      return data.data;
    }
    await delay(200);
    if (payload.isDefault) {
      mockDb.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    const created: Address = { ...payload, id: `addr-${Date.now()}` };
    mockDb.addresses.push(created);
    return created;
  },

  async deleteAddress(id: string): Promise<void> {
    if (!ENV.USE_MOCK_API) {
      await axiosClient.delete(`/customers/me/addresses/${id}`);
      return;
    }
    await delay(150);
    mockDb.addresses = mockDb.addresses.filter((a) => a.id !== id);
  },

  async setDefaultAddress(id: string): Promise<void> {
    if (!ENV.USE_MOCK_API) {
      await axiosClient.patch(`/customers/me/addresses/${id}`, { isDefault: true });
      return;
    }
    await delay(140);
    mockDb.addresses = mockDb.addresses.map((a) => ({ ...a, isDefault: a.id === id }));
  },
};
