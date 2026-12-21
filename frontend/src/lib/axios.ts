import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { ENV } from './env';
import { useAuthStore } from '@/store/auth.store';
import type { ApiError } from '@/types/api';

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const axiosClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, user, setSession, clearSession } = useAuthStore.getState();
  if (!refreshToken || !user) {
    clearSession();
    return null;
  }

  try {
    const response = await axios.post(`${ENV.API_BASE_URL}/auth/refresh`, {
      refresh_token: refreshToken,
    });
    const newAccessToken: string =
      response.data?.access_token ?? response.data?.data?.accessToken ?? response.data?.accessToken;
    if (!newAccessToken) {
      clearSession();
      return null;
    }
    setSession({ user, accessToken: newAccessToken, refreshToken });
    return newAccessToken;
  } catch {
    clearSession();
    return null;
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{
      message?: string;
      detail?: string;
      code?: string;
      fieldErrors?: Record<string, string[]>;
    }>;
    return {
      status: axiosErr.response?.status ?? 500,
      code: axiosErr.response?.data?.code ?? 'API_ERROR',
      message:
        axiosErr.response?.data?.message ??
        axiosErr.response?.data?.detail ??
        axiosErr.message ??
        'Something went wrong while communicating with the server.',
      fieldErrors: axiosErr.response?.data?.fieldErrors,
    };
  }
  if (error instanceof Error) {
    return { status: 400, code: 'CLIENT_ERROR', message: error.message };
  }
  return { status: 500, code: 'UNKNOWN_ERROR', message: 'An unexpected error occurred.' };
}

axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const nextToken = await refreshPromise;
      if (nextToken) {
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return axiosClient(originalRequest);
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);
