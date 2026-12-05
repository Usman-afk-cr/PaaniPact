import { api } from '../api';

const number = (value) => Number(value ?? 0);
const nullableHours = (minutes) =>
  minutes == null ? null : number(minutes) / 60;

const mapReport = (report = {}) => {
  const percentages = report.share_percentages ?? {};
  const lines = (report.lines ?? []).map((line) => ({
    participantId: line.participant_id,
    farmerId: String(line.farmer_id ?? ''),
    name: line.name ?? 'Farmer',
    allocatedHours: nullableHours(line.allocated_minutes),
    hours: nullableHours(line.actual_minutes),
    overtimeHours: nullableHours(line.overtime_minutes),
    hourlyRate: number(line.hourly_rate),
    baseCost: number(line.base_cost),
    overtimeCost: number(line.overtime_cost),
    actualWaterM3:
      line.actual_water_m3 == null ? null : number(line.actual_water_m3),
    fixedCost: number(line.fixed_cost),
    variableCost: number(line.variable_cost),
    amount: number(line.amount),
    paymentStatus: line.payment_status ?? null,
    sharePct: number(percentages[String(line.farmer_id)]),
  }));

  const totalHours = report.total_hours == null
    ? null
    : number(report.total_hours);

  return {
    id: String(report.id ?? report.session_id),
    sessionId: report.session_id,
    sessionTitle: report.session_title ?? 'Shared Water Session',
    tubewellName: report.tubewell_name ?? 'Tubewell',
    date: report.date ?? null,
    isDemo: false,
    isIndividual: Boolean(report.is_individual),
    pricingType: report.pricing_type ?? 'Unknown',
    totalCost: number(report.total_cost),
    sessionTotalCost: number(report.session_total_cost),
    sessionBaseCost: number(report.session_base_cost),
    hourlyRate:
      report.hourly_rate == null ? null : number(report.hourly_rate),
    totalHours,
    costPerHour: totalHours > 0
      ? number(report.total_cost) / totalHours
      : null,
    components: report.components ?? [],
    lines,
    formula: report.formula ?? 'Backend FairCost report.',
    hourlyUsageEstimateTotal: null,
    variableCostBasis: report.variable_cost_basis,
    paymentStatus: report.payment_status ?? null,
    status: report.status,
    generatedAt: report.generated_at ?? null,
  };
};

export const getCostReports = async () => {
  const response = await api.get('/sharing/cost-reports');
  return (response?.reports ?? []).map(mapReport);
};

export const getCostReport = async (id) => {
  const reports = await getCostReports();
  return reports.find(
    (report) => report.sessionId === Number(id) || report.id === String(id)
  ) ?? null;
};

export const generateCostReport = async () => {
  throw new Error('FairCost reports are persisted when the sharing session completes.');
};
