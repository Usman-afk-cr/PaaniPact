import { env } from '../config/env';
import { resetAllMockData } from '../mocks/mockDb';

/** Demo-only helpers. Do nothing when connected to the real backend. */
export const demoService = {
  isMock: env.useMockData,
  resetDemoData() {
    if (!env.useMockData) return false;
    resetAllMockData();
    return true;
  },
};
