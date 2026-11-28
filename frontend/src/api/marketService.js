import { apiClient } from './apiClient';
import { env } from '../config/env';
import { simulateRequest } from '../mock/mockDb';
import { marketPricesSeed, priceHistorySeed, MARKETS } from '../mock/data/market';

/**
 * Market service – mandi prices and price history.
 *
 * Expected backend endpoints:
 *   GET /market/prices                    → MarketPrice[]
 *   GET /market/prices/history?crop=Wheat → [{ month, <market>: price, ... }]
 *   GET /market/markets                   → string[]
 */

const mockService = {
  getPrices: () => simulateRequest(() => marketPricesSeed),
  getPriceHistory: (crop) => simulateRequest(() => priceHistorySeed[crop] ?? []),
  getMarkets: () => simulateRequest(() => MARKETS),
};

const apiService = {
  getPrices: () => apiClient.get('/market/prices'),
  getPriceHistory: (crop) => apiClient.get('/market/prices/history', { params: { crop } }),
  getMarkets: () => apiClient.get('/market/markets'),
};

export const marketService = env.useMock ? mockService : apiService;
