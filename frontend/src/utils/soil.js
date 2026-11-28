/**
 * Reference ranges used to interpret soil test values on the frontend.
 * These are general guideline values for Punjab soils, for display purposes only –
 * the backend or an agronomist may provide more precise thresholds later.
 */
export const SOIL_RANGES = {
  ph: { labelKey: 'soil.metrics.ph', unit: '', min: 6.5, max: 7.5, scaleMin: 4, scaleMax: 10 },
  moisture: { labelKey: 'soil.metrics.moisture', unit: '%', min: 25, max: 40, scaleMin: 0, scaleMax: 60 },
  nitrogen: { labelKey: 'soil.metrics.nitrogen', unit: 'kg/ha', min: 280, max: 560, scaleMin: 0, scaleMax: 700 },
  phosphorus: { labelKey: 'soil.metrics.phosphorus', unit: 'kg/ha', min: 10, max: 25, scaleMin: 0, scaleMax: 40 },
  potassium: { labelKey: 'soil.metrics.potassium', unit: 'kg/ha', min: 110, max: 280, scaleMin: 0, scaleMax: 400 },
  organicMatter: { labelKey: 'soil.metrics.organicMatter', unit: '%', min: 0.86, max: 1.5, scaleMin: 0, scaleMax: 2.5 },
  ec: { labelKey: 'soil.metrics.ec', unit: 'dS/m', min: 0, max: 4, scaleMin: 0, scaleMax: 8 },
};

/** Returns "Low", "Optimal" or "High" for a reading. */
export function getLevel(key, value) {
  const range = SOIL_RANGES[key];
  if (!range || value === null || value === undefined) return 'Unknown';
  if (value < range.min) return 'Low';
  if (value > range.max) return 'High';
  return 'Optimal';
}

export const LEVEL_VARIANT = { Low: 'yellow', Optimal: 'green', High: 'red', Unknown: 'neutral' };

/** Simple 0–100 score: share of indicators within their optimal range. */
export function soilHealthScore(report) {
  const keys = ['ph', 'moisture', 'nitrogen', 'phosphorus', 'potassium', 'organicMatter', 'ec'];
  const optimal = keys.filter((key) => getLevel(key, report[key]) === 'Optimal').length;
  return Math.round((optimal / keys.length) * 100);
}

export function scoreLabel(score) {
  if (score >= 75) return { labelKey: 'soil.score.good', variant: 'green' };
  if (score >= 45) return { labelKey: 'soil.score.fair', variant: 'yellow' };
  return { labelKey: 'soil.score.poor', variant: 'red' };
}
