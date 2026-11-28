import i18n from '../../i18n';
import { parseDate } from '../../utils/format';

/** Colour tone for a crop's progress bar based on its health. */
export const healthTone = (health) => ({ Healthy: 'green', 'Needs attention': 'yellow', Critical: 'red' })[health] || 'green';

/** Whole days between today and a date (negative if in the past). */
export function daysUntil(date) {
  const target = parseDate(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

export function harvestLabel(date) {
  const days = daysUntil(date);
  if (days > 1) return i18n.t('crops.harvestIn', { count: days });
  if (days === 1) return i18n.t('crops.harvestTomorrow');
  if (days === 0) return i18n.t('crops.harvestToday');
  return i18n.t('crops.harvestOverdue', { count: Math.abs(days) });
}
