import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import type { User } from '@/types/entities';
import { mapBackendUser, type BackendUser } from './mappers';
import { delay, mockDb } from './mock-db';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface AuthSessionResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const authApi = {
  async login(payload: LoginPayload): Promise<AuthSessionResponse> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.post<{
        access_token: string;
        refresh_token: string;
        user: BackendUser;
      }>('/auth/login', payload);
      return {
        user: mapBackendUser(data.user),
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
      };
    }

    await delay(250);
    const email = payload.email.trim().toLowerCase();
    const matched = mockDb.users.find((u) => u.email.toLowerCase() === email);
    if (!matched || payload.password.length < 6) {
      throw new Error('Invalid email or password. Try customer@aurelia.in or admin@aurelia.in (min 6 chars).');
    }
    return {
      user: matched,
      accessToken: `mock-jwt-${matched.role.toLowerCase()}-${Date.now()}`,
      refreshToken: `mock-refresh-${matched.id}`,
    };
  },

  async register(payload: RegisterPayload): Promise<{ user: User; message: string }> {
    if (!ENV.USE_MOCK_API) {
      const { data } = await axiosClient.post<BackendUser>('/auth/register', {
        full_name: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        password: payload.password,
      });
      return {
        user: mapBackendUser(data),
        message: 'Account created successfully. You may now sign in.',
      };
    }

    await delay(300);
    const exists = mockDb.users.some(
      (u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()
    );
    if (exists) {
      throw new Error('An account with this email already exists.');
    }
    const created: User = {
      id: `usr-${Date.now()}`,
      fullName: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim(),
      role: 'CUSTOMER',
      isVerified: false,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    mockDb.users.push(created);
    return {
      user: created,
      message: 'Account created. Please check your inbox to verify your email.',
    };
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    await delay(250);
    return {
      message: `If ${email} is registered, password reset instructions have been sent.`,
    };
  },

  async resetPassword(payload: { token: string; newPassword: string }): Promise<{ message: string }> {
    await delay(250);
    if (!payload.token) throw new Error('Invalid or expired password reset token.');
    return { message: 'Your password has been updated. You may now sign in.' };
  },

  async verifyEmail(token: string): Promise<{ verified: boolean; message: string }> {
    await delay(250);
    if (token === 'invalid') {
      throw new Error('Verification link is invalid or expired.');
    }
    return { verified: true, message: 'Email verified successfully. Your account is now active.' };
  },
};
