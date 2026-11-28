import { fromMinutes, toMinutes } from '../../../utils/format';

/**
 * FairTurn – DEMO ALLOCATION (frontend simulation, not the real algorithm).
 *
 * Priority score (0–1) = 0.45 × growth-stage weight + 0.30 × crop water sensitivity
 *                      + 0.25 × water stress (days since last irrigation ÷ 14, max 1)
 * If the requested hours exceed the window, everyone is scaled down proportionally
 * (rounded to 15 minutes). Turns are then scheduled one after another, highest priority first.
 *
 * When the backend provides FairTurn, sharing.api.js returns its result instead – the UI only
 * reads { entries, notes, totalAvailableHours, totalRequestedHours }.
 */

const STAGE_WEIGHT = { Initial: 0.6, Development: 0.8, 'Mid-season': 1, 'Late season': 0.5, Harvest: 0.2 };
const SENSITIVITY = { Potato: 1, Rice: 1, Vegetables: 0.95, Maize: 0.85, Wheat: 0.8, Sugarcane: 0.7, Cotton: 0.7, Gram: 0.6, Mustard: 0.6, Fodder: 0.6 };

const round = (value, step = 0.25) => Math.round(value / step) * step;

export function simulateFairTurn({ startTime, totalHours, participants, today = new Date() }) {
  const scored = participants.map((p) => {
    const stage = STAGE_WEIGHT[p.growthStage] ?? 0.6;
    const sensitivity = SENSITIVITY[p.cropType] ?? 0.7;
    const daysSince = p.lastIrrigationDate ? Math.max(0, (today - new Date(p.lastIrrigationDate)) / 86400000) : 7;
    const stress = Math.min(daysSince / 14, 1);
    const priorityScore = +(0.45 * stage + 0.3 * sensitivity + 0.25 * stress).toFixed(2);
    const reasons = [
      `${p.cropType || 'Crop'} at ${p.growthStage || 'unknown'} stage (weight ${stage})`,
      `Crop water sensitivity ${sensitivity}`,
      p.lastIrrigationDate ? `${Math.round(daysSince)} days since last irrigation` : 'Last irrigation date not provided (assumed 7 days)',
    ];
    return { ...p, priorityScore, reasons };
  });

  scored.sort((a, b) => b.priorityScore - a.priorityScore || String(a.joinedAt).localeCompare(String(b.joinedAt)));

  const totalRequestedHours = scored.reduce((sum, p) => sum + Number(p.requestedHours || 0), 0);
  const scale = totalRequestedHours > totalHours ? totalHours / totalRequestedHours : 1;
  const notes = [];

  let allocated = scored.map((p) => ({ ...p, allocatedHours: scale < 1 ? round(p.requestedHours * scale) : Number(p.requestedHours) }));
  if (scale < 1) {
    // Fix rounding drift so the total exactly matches the window.
    const drift = totalHours - allocated.reduce((s, p) => s + p.allocatedHours, 0);
    if (allocated.length && drift !== 0) allocated[0].allocatedHours = round(allocated[0].allocatedHours + drift);
    notes.push(`Requested ${totalRequestedHours} h but only ${totalHours} h are available, so every request was scaled to ${Math.round(scale * 100)}%.`);
  } else {
    notes.push(`All requests fit in the ${totalHours}-hour window, so everyone received the full requested time.`);
  }
  notes.push('Turn order follows the priority score (growth stage, crop sensitivity, water stress).');

  let cursor = toMinutes(startTime);
  allocated = allocated.map((p, index) => {
    const start = cursor;
    cursor += p.allocatedHours * 60;
    return {
      farmerId: p.farmerId,
      name: p.name,
      order: index + 1,
      requestedHours: Number(p.requestedHours),
      allocatedHours: p.allocatedHours,
      startTime: fromMinutes(start),
      endTime: fromMinutes(cursor),
      priorityScore: p.priorityScore,
      reasons: p.reasons,
    };
  });

  return {
    isDemo: true,
    method: 'Demo priority heuristic (frontend simulation)',
    totalAvailableHours: totalHours,
    totalRequestedHours,
    entries: allocated,
    notes,
  };
}
