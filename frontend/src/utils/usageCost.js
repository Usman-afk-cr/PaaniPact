const money = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;

export const calculateHourlyUsageEstimate = (
  allocatedMinutes,
  actualMinutes,
  hourlyRate,
) => {
  const allocated = Math.max(0, Number(allocatedMinutes) || 0);
  const actual = actualMinutes == null
    ? null
    : Math.max(0, Number(actualMinutes) || 0);
  const rate = hourlyRate == null
    ? null
    : Math.max(0, Number(hourlyRate) || 0);

  if (actual == null || rate == null) {
    return {
      allocatedHours: allocated / 60,
      actualHours: actual == null ? null : actual / 60,
      overtimeHours: actual == null ? null : Math.max(0, actual - allocated) / 60,
      hourlyRate: rate,
      baseCost: null,
      overtimeCost: null,
      total: null,
    };
  }

  const baseMinutes = Math.min(actual, allocated);
  const overtimeMinutes = Math.max(0, actual - allocated);
  const total = money((actual / 60) * rate);
  const baseCost = money((baseMinutes / 60) * rate);

  return {
    allocatedHours: allocated / 60,
    actualHours: actual / 60,
    overtimeHours: overtimeMinutes / 60,
    hourlyRate: rate,
    baseCost,
    overtimeCost: money(total - baseCost),
    total,
  };
};
