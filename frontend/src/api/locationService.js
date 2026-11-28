import { apiClient } from './apiClient';
import { env } from '../config/env';
import { simulateRequest } from '../mock/mockDb';
import { serviceProvidersSeed } from '../mock/data/locations';
import { tubeWellService } from './tubeWellService';

/**
 * Location service – everything shown on the Nearby Services map.
 *
 * - Shops, water sources, machinery and nearby farmers come from GET /locations/providers.
 * - Tube wells come from the tube well service (registered by owners/admins), so a tube well
 *   registered or switched off in the owner/admin dashboards appears/changes on the map.
 *
 * Distances are calculated on the frontend (utils/geo.js) – the backend only returns coordinates.
 *
 * Expected backend endpoints:
 *   GET /locations/providers?lat=&lng=&radiusKm=&category=   → ServiceProvider[] (no tube wells)
 *   GET /tube-wells?active=true                               → TubeWell[]
 */

/** Converts a tube well record into the common "provider" shape used by the map. */
export function tubeWellToProvider(tw) {
  return {
    id: tw.id,
    name: tw.name,
    category: 'tubewell',
    lat: tw.lat,
    lng: tw.lng,
    address: tw.address,
    phone: tw.ownerPhone,
    availability: tw.availability,
    verified: tw.ownershipStatus === 'verified',
    isMock: env.useMock,
    hours: tw.operatingHours ? `${tw.operatingHours.open} – ${tw.operatingHours.close}` : '',
    description: tw.notes,
    tubeWell: tw,
  };
}

const mockService = {
  getProviders: async ({ category } = {}) => {
    const [providers, wells] = await Promise.all([
      simulateRequest(() => serviceProvidersSeed),
      category && category !== 'tubewell' ? Promise.resolve([]) : tubeWellService.listActive(),
    ]);
    const all = [...wells.map(tubeWellToProvider), ...providers];
    return category ? all.filter((p) => p.category === category) : all;
  },
};

const apiService = {
  getProviders: async ({ lat, lng, radiusKm, category } = {}) => {
    const [providers, wells] = await Promise.all([
      category === 'tubewell' ? Promise.resolve([]) : apiClient.get('/locations/providers', { params: { lat, lng, radiusKm, category } }),
      category && category !== 'tubewell' ? Promise.resolve([]) : tubeWellService.listActive(),
    ]);
    return [...wells.map(tubeWellToProvider), ...providers];
  },
};

export const locationService = env.useMock ? mockService : apiService;
