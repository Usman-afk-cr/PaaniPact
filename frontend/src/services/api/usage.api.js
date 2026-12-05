import { api, mutate } from '../api';

const mapTurn = (record) => {
  const actualMinutes = record.ActualMinutes == null
    ? null
    : Number(record.ActualMinutes);
  const allocatedMinutes = Number(record.AllocatedMinutes ?? 0);
  const actualWaterM3 = record.ActualWaterM3 == null
    ? null
    : Number(record.ActualWaterM3);

  return {
    id: record.UsageID == null
      ? `turn-${record.ParticipantID}`
      : `session-usage-${record.UsageID}`,
    participantId: Number(record.ParticipantID),
    farmerId: Number(record.FarmerID),
    farmerName: record.FarmerName ?? 'Farmer',
    sessionId: String(record.SessionID),
    sessionTitle: record.SessionTitle ?? 'Shared water session',
    sessionStatus: record.SessionStatus,
    tubewellName: record.TubewellTitle ?? 'Tubewell',
    sessionDate: record.StartTime ?? null,
    date: record.UsageDate ?? record.CreatedAt ?? null,
    startTime: record.StartTime ?? null,
    endTime: record.EndTime ?? null,
    source: 'session',
    refId: String(record.SessionID),
    allocatedMinutes,
    allocatedHours: allocatedMinutes / 60,
    actualMinutes,
    hours: actualMinutes == null ? null : actualMinutes / 60,
    overtimeMinutes: Number(record.OvertimeMinutes ?? 0),
    overtimeHours: Number(record.OvertimeMinutes ?? 0) / 60,
    actualWaterM3,
    litres: actualWaterM3 == null ? null : actualWaterM3 * 1000,
    hourlyRate: Number(record.HourlyRate ?? 0),
    reportCount: Number(record.ReportCount ?? 0),
    participantStatus: record.ParticipantStatus,
    status: record.SubmissionStatus ?? 'Awaiting Report',
    notes: record.Notes ?? null,
    fixedCostShare: Number(record.FixedCostShare ?? 0),
    variableCostShare: Number(record.VariableCostShare ?? 0),
  };
};

export const getUsageOverview = async () => {
  const result = await api.get('/sharing/usage');

  const turns = (result?.turns ?? []).map(mapTurn);
  const usage = turns.filter((turn) => turn.actualMinutes != null);
  return { usage, turns };
};

export const getUsage = async () => (await getUsageOverview()).usage;

export const recordUsage = async ({
  participantId,
  actualMinutes,
  actualWaterM3,
  usageDate,
  notes,
}) => {
  if (!participantId) {
    throw new Error('Select an allocated sharing-session turn.');
  }
  const result = await mutate(
    api.post(`/sharing/participants/${participantId}/usage`, {
      actual_minutes: Number(actualMinutes),
      actual_water_m3:
        actualWaterM3 === '' || actualWaterM3 == null
          ? null
          : Number(actualWaterM3),
      usage_date: usageDate,
      notes: notes?.trim() || null,
    }),
    'usage',
    'sessions',
    'allocations',
    'costReports'
  );
  return result;
};

export const confirmUsage = async (participantId) => {
  if (!participantId) {
    throw new Error('Participant ID is required to confirm usage.');
  }
  return mutate(
    api.post(`/sharing/participants/${participantId}/usage/confirm`),
    'usage',
    'sessions',
    'allocations',
    'costReports'
  );
};

export const deleteUsage = async () => {
  throw new Error('Usage deletion endpoint is not implemented in the backend.');
};
