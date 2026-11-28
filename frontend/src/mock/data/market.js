import { daysFromToday, seededRandom } from '../mockUtils';

/**
 * MOCK DATA – illustrative mandi (market) prices in PKR.
 * These are NOT live prices. They are generated deterministically so the demo looks
 * consistent on every load.
 */

export const MARKETS = ['Lahore', 'Faisalabad', 'Multan', 'Okara', 'Sahiwal'];

const CROPS = [
  { crop: 'Wheat', category: 'Grain', unit: '40 kg', base: 3600 },
  { crop: 'Rice (Super Basmati)', category: 'Grain', unit: '40 kg', base: 9200 },
  { crop: 'Rice (IRRI-6)', category: 'Grain', unit: '40 kg', base: 4300 },
  { crop: 'Maize', category: 'Grain', unit: '40 kg', base: 2650 },
  { crop: 'Cotton (Phutti)', category: 'Cash crop', unit: '40 kg', base: 8400 },
  { crop: 'Sugarcane', category: 'Cash crop', unit: '40 kg', base: 425 },
  { crop: 'Mustard', category: 'Oilseed', unit: '40 kg', base: 7600 },
  { crop: 'Gram (Chickpea)', category: 'Pulse', unit: '40 kg', base: 9800 },
  { crop: 'Potato', category: 'Vegetable', unit: '40 kg', base: 2100 },
  { crop: 'Onion', category: 'Vegetable', unit: '40 kg', base: 3400 },
  { crop: 'Tomato', category: 'Vegetable', unit: '40 kg', base: 4200 },
];

const random = seededRandom(2026);
const roundTo = (value, step) => Math.round(value / step) * step;
const step = (base) => (base < 1000 ? 5 : 10);

export const marketPricesSeed = CROPS.flatMap((item, cropIndex) =>
  MARKETS.map((market, marketIndex) => {
    const marketFactor = 0.94 + random() * 0.12; // ±6% between markets
    const current = roundTo(item.base * marketFactor, step(item.base));
    const change = (random() - 0.45) * 0.08; // mostly small moves, slight upward bias
    const previous = roundTo(current / (1 + change), step(item.base));
    return {
      id: `price-${cropIndex}-${marketIndex}`,
      crop: item.crop,
      category: item.category,
      market,
      unit: item.unit,
      currentPrice: current,
      previousPrice: previous,
      updatedAt: daysFromToday(-Math.floor(random() * 2)),
    };
  }),
);

const MONTHS_BACK = 6;

function monthLabel(offset) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - offset);
  return d.toLocaleString('en', { month: 'short' });
}

/** Six-month price history per crop for three main markets. */
export const priceHistorySeed = CROPS.reduce((history, item) => {
  const historyRandom = seededRandom(item.base);
  history[item.crop] = Array.from({ length: MONTHS_BACK }, (_, i) => {
    const offset = MONTHS_BACK - 1 - i;
    const seasonal = 1 + Math.sin((i / MONTHS_BACK) * Math.PI) * 0.06;
    const point = { month: monthLabel(offset) };
    ['Lahore', 'Faisalabad', 'Multan'].forEach((market) => {
      point[market] = roundTo(item.base * seasonal * (0.93 + historyRandom() * 0.12), step(item.base));
    });
    return point;
  });
  return history;
}, {});
