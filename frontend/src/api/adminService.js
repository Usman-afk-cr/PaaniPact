import { apiClient } from './apiClient';
import { env } from '../config/env';
import { simulateRequest } from '../mock/mockDb';
import { requestsDb, tubeWellsDb, usersDb } from '../mock/collections';
import { publicUser, requireUser } from '../mock/session';

/**
 * Admin statistics for the overview and reports pages.
 *
 * Expected backend endpoints:
 *   GET /admin/overview → { stats, registrationsByMonth[], requestsByStatus[], recentUsers[], recentRequests[] }
 *   GET /admin/reports  → { requestsByWeek[], wellsByAvailability[], topTubeWells[], requestsByTehsil[], responseStats }
 */

const monthKey = (iso) => iso.slice(0, 7); // "2026-11"

function lastMonths(count) {
  const months = [];
  const d = new Date();
  d.setDate(1);
  for (let i = count - 1; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    months.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`);
  }
  return months;
}

const countBy = (list, keyFn) =>
  list.reduce((acc, item) => {
    const key = keyFn(item);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

const mockService = {
  getOverview: () =>
    simulateRequest(() => {
      requireUser(['admin']);
      const users = usersDb.all();
      const wells = tubeWellsDb.all();
      const requests = requestsDb.all();
      const farmers = users.filter((u) => u.role === 'farmer');
      const owners = users.filter((u) => u.role === 'owner');

      const registrationsByMonth = lastMonths(6).map((month) => ({
        month,
        farmers: farmers.filter((u) => monthKey(u.createdAt) === month).length,
        owners: owners.filter((u) => monthKey(u.createdAt) === month).length,
      }));
      const statusCounts = countBy(requests, (r) => r.status);

      return {
        stats: {
          farmers: farmers.length,
          owners: owners.length,
          tubeWells: wells.length,
          activeTubeWells: wells.filter((w) => w.isActive && w.availability === 'Available').length,
          pendingRequests: statusCounts.Pending ?? 0,
          completedRequests: statusCounts.Completed ?? 0,
          pendingVerification: wells.filter((w) => w.ownershipStatus === 'pending_verification').length,
        },
        registrationsByMonth,
        requestsByStatus: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
        recentUsers: [...farmers, ...owners].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map(publicUser),
        recentRequests: [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
      };
    }),

  getReports: () =>
    simulateRequest(() => {
      requireUser(['admin']);
      const wells = tubeWellsDb.all();
      const requests = requestsDb.all();
      const users = usersDb.all();

      // Requests per week for the last 8 weeks.
      const weekStart = (date) => {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - d.getDay());
        return d.toISOString().slice(0, 10);
      };
      const weeks = Array.from({ length: 8 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (7 - i) * 7);
        return weekStart(d);
      });
      const byWeek = countBy(requests, (r) => weekStart(r.createdAt));
      const responded = requests.filter((r) => r.history.length > 1);
      const accepted = requests.filter((r) => r.history.some((h) => h.status === 'Accepted'));

      const ownerTehsil = Object.fromEntries(users.map((u) => [u.id, u.tehsil]));
      return {
        requestsByWeek: weeks.map((week) => ({ week, count: byWeek[week] ?? 0 })),
        wellsByAvailability: Object.entries(countBy(wells.filter((w) => w.isActive), (w) => w.availability)).map(([name, value]) => ({ name, value })),
        wellsByStatus: [
          { name: 'Active', value: wells.filter((w) => w.isActive).length },
          { name: 'Inactive', value: wells.filter((w) => !w.isActive).length },
        ],
        topTubeWells: Object.entries(countBy(requests, (r) => r.tubeWellId))
          .map(([id, count]) => ({ id, name: wells.find((w) => w.id === id)?.name ?? id, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5),
        requestsByTehsil: Object.entries(countBy(requests, (r) => ownerTehsil[r.farmerId] ?? '—')).map(([name, value]) => ({ name, value })),
        responseStats: {
          total: requests.length,
          responseRate: requests.length ? Math.round((responded.length / requests.length) * 100) : 0,
          acceptanceRate: responded.length ? Math.round((accepted.length / responded.length) * 100) : 0,
          adminInterventions: requests.filter((r) => r.history.some((h) => h.by.role === 'admin')).length,
        },
      };
    }),
};

const apiService = {
  getOverview: () => apiClient.get('/admin/overview'),
  getReports: () => apiClient.get('/admin/reports'),
};

export const adminService = env.useMock ? mockService : apiService;
