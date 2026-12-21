const rawBackendHost = import.meta.env.VITE_BACKEND_HOST?.trim();
const resolvedFromHost = rawBackendHost
  ? `${rawBackendHost.startsWith('http') ? rawBackendHost : `https://${rawBackendHost}`}/api/v1`
  : undefined;

export const ENV = {
  API_BASE_URL:
    import.meta.env.VITE_API_BASE_URL || resolvedFromHost || 'http://127.0.0.1:8000/api/v1',
  USE_MOCK_API: import.meta.env.VITE_USE_MOCK_API !== 'false',
  RAZORPAY_KEY_ID: import.meta.env.VITE_RAZORPAY_KEY_ID ?? '',
} as const;
