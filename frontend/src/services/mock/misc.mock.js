import { db } from '../../mocks/store';
import { weatherSeed } from '../../mocks/weather';
import { aiFallback, aiTopics } from '../../mocks/aiResponses';
import { simulateRequest } from '../../mocks/mockDb';
import { requireUser } from '../../mocks/session';
import { distanceKm } from '../../utils/geo';
import { formatPKR } from '../../utils/format';

/* ---------------- Weather (mock) ---------------- */
export const getWeather = () => simulateRequest(() => weatherSeed);

/* ---------------- Notifications (mock) ---------------- */
export const getNotifications = () =>
  simulateRequest(() => {
    const user = requireUser();
    return db.notifications.filter((n) => n.userId === user.id).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  });

export const markNotificationRead = (id) => simulateRequest(() => db.notifications.update(id, { read: true }));

export const markAllNotificationsRead = () =>
  simulateRequest(() => {
    const user = requireUser();
    db.notifications.filter((n) => n.userId === user.id && !n.read).forEach((n) => db.notifications.update(n.id, { read: true }));
    return true;
  });

/* ---------------- AI assistant (SIMULATED, rule-based) ---------------- */
const TUBEWELL_WORDS = ['tubewell', 'tube well', 'well', 'water near', 'cheapest', 'nearest', 'closest', 'solar', 'available', 'price', 'book'];

function answerTubewells(text, user) {
  const origin = user?.farmLocation ?? null;
  let list = db.tubewells.filter((t) => t.isListed).map((t) => ({ ...t, distanceKm: origin ? distanceKm(origin, t) : null }));
  const filters = [];
  if (text.includes('solar')) {
    list = list.filter((t) => t.powerSource === 'Solar');
    filters.push('solar powered');
  }
  if (text.includes('diesel')) {
    list = list.filter((t) => t.powerSource === 'Diesel');
    filters.push('diesel');
  }
  if (text.includes('available') || text.includes('now') || text.includes('book')) {
    list = list.filter((t) => t.status === 'Available');
    filters.push('available');
  }
  let sortLabel = 'nearest first';
  if (text.includes('cheap') || text.includes('price') || text.includes('low cost')) {
    list.sort((a, b) => a.pricePerHour - b.pricePerHour);
    sortLabel = 'cheapest first';
  } else {
    list.sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));
  }
  const top = list.slice(0, 3);
  if (!top.length) return { answer: `I couldn't find any ${filters.join(', ')} tubewells in the stored records.`, tubewells: [], grounded: true };
  const lines = top.map((t, i) => `${i + 1}. ${t.name} – ${formatPKR(t.pricePerHour)}/hour, ${t.status.toLowerCase()}${t.distanceKm != null ? `, ${t.distanceKm.toFixed(1)} km away` : ''}`);
  return {
    answer: `From the registered tubewell records (${[...filters, sortLabel].join(', ')}):\n${lines.join('\n')}\n\nOpen a tubewell to see its free slots and send a booking request.`,
    tubewells: top.map((t) => ({ id: t.id, name: t.name, pricePerHour: t.pricePerHour, status: t.status, distanceKm: t.distanceKm })),
    grounded: true,
    followUps: ['Show solar tubewells', 'Which tubewells are available now?'],
  };
}

export const askAssistant = (message) =>
  simulateRequest(() => {
    const user = requireUser();
    const text = message.toLowerCase();
    if (TUBEWELL_WORDS.some((w) => text.includes(w)) && !text.includes('wheat')) return { ...answerTubewells(text, user), simulated: true };
    const topic = aiTopics.find((t) => t.keywords.some((k) => text.includes(k)));
    if (topic) return { answer: topic.answer, followUps: topic.followUps, tubewells: [], grounded: false, simulated: true };
    return { answer: aiFallback, followUps: ['Find the cheapest tubewell near me', 'When should I irrigate wheat?'], tubewells: [], grounded: false, simulated: true };
  });
