import { axiosClient } from '@/lib/axios';
import { ENV } from '@/lib/env';
import { delay } from './mock-db';

export const newsletterApi = {
  async subscribe(email: string): Promise<void> {
    if (!ENV.USE_MOCK_API) {
      await axiosClient.post('/newsletter/subscribe', { email: email.trim() });
      return;
    }
    await delay(150);
  },
};
