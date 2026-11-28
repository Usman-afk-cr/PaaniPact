import { apiClient } from './apiClient';
import { env } from '../config/env';
import { cropService } from './cropService';
import { irrigationService } from './irrigationService';
import { weatherService } from './weatherService';

/**
 * Dashboard service – numbers for the four overview cards.
 *
 * Expected backend endpoint:
 *   GET /dashboard/summary → {
 *     totalCrops, totalAreaAcres, activeFields,
 *     weather:    { temperature, condition, icon },
 *     irrigation: { systemStatus, nextScheduled: { field, date, startTime } | null }
 *   }
 */

const mockService = {
  // In mock mode we build the summary from the other mock services, so it always
  // reflects what the user added or edited elsewhere in the app.
  getSummary: async () => {
    const [crops, weather, overview, schedules] = await Promise.all([
      cropService.list(),
      weatherService.getWeather(),
      irrigationService.getOverview(),
      irrigationService.listSchedules(),
    ]);
    const upcoming = schedules
      .filter((s) => s.status === 'Scheduled')
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))[0];

    // No extra simulateRequest here – the calls above already include mock latency.
    return {
      totalCrops: crops.length,
      totalAreaAcres: crops.reduce((sum, c) => sum + Number(c.areaAcres || 0), 0),
      activeFields: new Set(crops.map((c) => c.field)).size,
      weather: {
        temperature: weather.current.temperature,
        condition: weather.current.condition,
        icon: weather.current.icon,
      },
      irrigation: {
        systemStatus: overview.status.systemStatus,
        nextScheduled: upcoming ? { field: upcoming.field, date: upcoming.date, startTime: upcoming.startTime } : null,
      },
    };
  },
};

const apiService = {
  getSummary: () => apiClient.get('/dashboard/summary'),
};

export const dashboardService = env.useMock ? mockService : apiService;
