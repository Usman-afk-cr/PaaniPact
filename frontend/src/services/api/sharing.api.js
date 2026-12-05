
import { api, mutate } from '../api';
import { getCostReport } from './cost.api';

const pick = (obj, ...keys) => {
  for (const key of keys) {
    if (obj?.[key] !== undefined && obj?.[key] !== null) {
      return obj[key];
    }
  }
  return undefined;
};

const number = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const hoursBetween = (start, end) => {
  if (!start || !end) return 0;

  const a = new Date(start);
  const b = new Date(end);

  if (!Number.isNaN(a.getTime()) && !Number.isNaN(b.getTime())) {
    return Math.max(0, (b - a) / 3600000);
  }

  return 0;
};

const normalizeSessionStatus = (value) => {
  const status = String(value ?? 'Open').trim().toLowerCase().replace(/[\s_-]+/g, '');
  const known = {
    pendingapproval: 'Pending approval',
    open: 'Open',
    allocated: 'Allocated',
    inprogress: 'Allocated',
    completed: 'Completed',
    cancelled: 'Cancelled',
    declined: 'Declined',
  };
  return known[status] ?? String(value ?? 'Open').trim();
};

const mapParticipant = (p = {}) => {
  const actualMinutes = pick(p, 'ActualMinutes', 'actual_minutes');
  const actualWaterM3 = pick(p, 'ActualWaterM3', 'actual_water_m3');
  const fixedCostShare = number(pick(p, 'FixedCostShare', 'fixed_cost_share'));
  const variableCostShare = number(pick(p, 'VariableCostShare', 'variable_cost_share'));
  const requestedMinutes = number(pick(p, 'RequestedMinutes', 'requested_minutes'));
  const allocatedMinutes = number(pick(p, 'AllocatedMinutes', 'allocated_minutes'));
  const turnOrder = pick(p, 'TurnOrder', 'turn_order');

  return {
    ...p,
    id: pick(p, 'ParticipantID', 'participant_id', 'id'),
    participantId: pick(p, 'ParticipantID', 'participant_id', 'id'),
    farmerId: pick(p, 'FarmerID', 'farmer_id', 'farmerId'),
    name: pick(p, 'FarmerName', 'farmer_name', 'name') || 'Farmer',
    requestedMinutes,
    allocatedMinutes,
    requestedHours: requestedMinutes / 60,
    allocatedHours: allocatedMinutes / 60,
    priorityScore: pick(p, 'PriorityScore', 'priority_score') == null ? null : number(pick(p, 'PriorityScore', 'priority_score')),
    priorityWeight: pick(p, 'PriorityWeight', 'priority_weight') == null ? null : number(pick(p, 'PriorityWeight', 'priority_weight')),
    turnOrder,
    order: number(turnOrder, 0),
    reasons:
      Array.isArray(p.reasons)
        ? p.reasons
        : Array.isArray(p.crop_assessment?.reason)
          ? p.crop_assessment.reason
          : p.crop_assessment?.reason
            ? [p.crop_assessment.reason]
            : [],
    fixedCostShare,
    variableCostShare,
    actualMinutes: actualMinutes == null ? null : number(actualMinutes),
    actualWaterM3: actualWaterM3 == null ? null : number(actualWaterM3),
    totalCostShare: fixedCostShare + variableCostShare,
    status: pick(p, 'ParticipantStatus', 'participant_status', 'status'),
  };
};

const mapSession = (s = {}) => {
  const participants = (s.participants ?? []).map(mapParticipant);

  const startTime = pick(s, 'StartTime', 'start_time');
  const endTime = pick(s, 'EndTime', 'end_time');

  const id = pick(s, 'SessionID', 'session_id', 'id');
  const ownerId = pick(s, 'OwnerID', 'owner_id');

  return {
    ...s,
    id,
    sessionId: id,
    session_id: id,
    ownerId,
    title: pick(s, 'SessionTitle', 'session_title', 'title') || 'Shared Water Session',
    status: normalizeSessionStatus(
      pick(s, 'SessionStatus', 'session_status', 'status')
    ),
    startTime,
    endTime,
    date: startTime,
    totalHours: hoursBetween(startTime, endTime),
    fixedCostTotal: number(pick(s, 'FixedCostTotal', 'fixed_cost_total')),
    variableCostTotal: number(pick(s, 'VariableCostTotal', 'variable_cost_total')),
    maxParticipants: number(pick(s, 'MaxParticipants', 'max_participants'), 10),
    participantCount: number(
      pick(s, 'ParticipantCount', 'participant_count'),
      participants.length
    ),
    requestedHoursTotal:
      pick(s, 'TotalRequestedMinutes', 'total_requested_minutes') == null
        ? participants.reduce((sum, participant) => sum + participant.requestedHours, 0)
        : number(pick(s, 'TotalRequestedMinutes', 'total_requested_minutes')) / 60,
    participants,
    usage: [],
    tubewellId: pick(s, 'TubewellID', 'tubewell_id'),
    tubewellName: pick(s, 'TubewellTitle', 'tubewell_title') || 'Tubewell',
    address: pick(s, 'Address', 'address') || '',
    ownerName: pick(s, 'OwnerName', 'owner_name') || 'Tubewell Owner',
    pricePerHour: number(pick(s, 'HourlyRate', 'hourly_rate')),
    isCreator: false,
    isParticipant: false,
  };
};

const mapAllocation = (result = {}, session = {}) => {
  const participants = (result.participants ?? [])
    .map(mapParticipant)
    .sort((a, b) => (a.turnOrder || 0) - (b.turnOrder || 0));

  let cursor = session.startTime ? new Date(session.startTime) : null;
  const entries = participants.map((p, index) => {
    const savedStart = pick(p, 'ScheduledStartTime', 'scheduled_start_time');
    const savedEnd = pick(p, 'ScheduledEndTime', 'scheduled_end_time');
    const start = savedStart
      ? new Date(savedStart)
      : cursor && !Number.isNaN(cursor.getTime())
        ? new Date(cursor)
        : null;
    const end = savedEnd
      ? new Date(savedEnd)
      : start
        ? new Date(start.getTime() + p.allocatedMinutes * 60000)
        : null;
    if (end) cursor = end;
    return {
      ...p,
      order: p.turnOrder || index + 1,
      startTime: start ? start.toISOString() : null,
      endTime: end ? end.toISOString() : null,
      reasons: p.reasons ?? [],
    };
  });

  return {
    ...result,
    entries,
    participants: entries,
    totalAvailableHours: number(result.available_slot_minutes) / 60,
    totalRequestedHours: entries.reduce((sum, p) => sum + p.requestedHours, 0),
    totalAllocatedHours: number(result.total_allocated_minutes) / 60,
    unusedHours: number(result.unused_minutes) / 60,
    method: result.allocation_method || '',
    costMethod: result.cost_method || {},
  };
};

export const listSessions = async () => {
  const me = await api.get('/auth/me');
  const user = me?.user ?? me;

  const role = String(user?.role ?? '').toLowerCase();
  const userId = pick(user, 'user_id', 'UserID', 'id');

  if (role === 'owner') {
    const result = await api.get('/sharing/my-sessions');

    return (result?.sessions ?? []).map((item) => ({
      ...mapSession(item),
      isCreator: true,
      isParticipant: false,
    }));
  }

  const [open, mine] = await Promise.all([
    api.get('/sharing/open'),
    api.get('/sharing/my-participation'),
  ]);

  const participationRows = mine?.participations ?? [];
  const participationBySession = new Map(
    participationRows.map((item) => [
      String(pick(item, 'SessionID', 'session_id', 'id')),
      item,
    ])
  );
  const unique = new Map();
  for (const item of [...(open?.sessions ?? []), ...participationRows]) {
    unique.set(String(pick(item, 'SessionID', 'session_id', 'id')), item);
  }

  return [...unique.entries()].map(([sessionId, item]) => {
    const participation = participationBySession.get(sessionId);
    const session = mapSession({
      ...item,
      participants: participation ? [participation] : item.participants,
    });
    const ownParticipant = participation ? mapParticipant(participation) : null;
    let scheduledStartTime = null;
    let scheduledEndTime = null;
    const minutesBeforeTurn = pick(participation, 'MinutesBeforeTurn', 'minutes_before_turn');

    if (
      ownParticipant?.turnOrder != null &&
      minutesBeforeTurn != null &&
      ['Allocated', 'Completed'].includes(session.status) &&
      session.startTime
    ) {
      const start = new Date(session.startTime);
      if (!Number.isNaN(start.getTime())) {
        start.setTime(start.getTime() + number(minutesBeforeTurn) * 60000);
        const end = new Date(start.getTime() + ownParticipant.allocatedMinutes * 60000);
        scheduledStartTime = start.toISOString();
        scheduledEndTime = end.toISOString();
      }
    }

    return {
      ...session,
      isCreator: false,
      isParticipant: Boolean(participation) || Boolean(
        userId &&
        String(pick(item, 'FarmerID', 'farmer_id')) === String(userId)
      ) || Boolean(item.isParticipant),
      myParticipation: ownParticipant
        ? {
            ...ownParticipant,
            joinedAt: pick(participation, 'JoinedAt', 'joined_at') ?? null,
            scheduledStartTime,
            scheduledEndTime,
          }
        : null,
    };
  });
};

export const getSession = async (id) => {
  const [me, result] = await Promise.all([
    api.get('/auth/me'),
    api.get(`/sharing/sessions/${id}`),
  ]);

  const user = me?.user ?? me;
  const role = String(user?.role ?? '').toLowerCase();
  const userId = pick(user, 'user_id', 'UserID', 'id');

  const rawSession = result?.session ?? {};
  const session = mapSession({
    ...rawSession,
    participants: result?.participants ?? [],
  });

  const isOwner =
    userId &&
    String(session.ownerId) === String(userId);

  const isParticipant = session.participants.some(
    (p) => String(p.farmerId) === String(userId)
  );

  let allocation = null;

  if (['Allocated', 'Completed'].includes(session.status)) {
    const allocationResult = await api.get(
      `/sharing/sessions/${id}/allocation`
    );
    if (
      allocationResult.session_status &&
      normalizeSessionStatus(allocationResult.session_status) !== session.status
    ) {
      throw new Error(
        `Session status is ${session.status}, but its allocation reports ${allocationResult.session_status}. Refresh and try again.`
      );
    }
    allocation = mapAllocation(allocationResult, session);
    if (!allocation.entries.length) {
      throw new Error(
        `Session is marked ${session.status}, but no persisted allocation participants were returned.`
      );
    }
  }

  const finalCosts = allocation?.participants ?? [];
  const costReport = session.status === 'Completed'
    ? await getCostReport(id)
    : null;

  const usage = finalCosts
    .filter((participant) => participant.actualMinutes > 0 || participant.actualWaterM3 != null)
    .map((participant) => ({
      id: participant.participantId,
      farmerName: participant.name,
      hours: participant.actualMinutes == null ? null : participant.actualMinutes / 60,
      actualWaterM3: participant.actualWaterM3,
      source: 'session',
      status: 'Recorded',
    }));

  return {
    ...session,
    role,
    isOwner: Boolean(isOwner),
    isCreator: Boolean(isOwner),
    isParticipant: Boolean(isParticipant),
    allocation,
    usage,
    costReport,
    costComponents: [
      { label: 'Fixed cost', amount: session.fixedCostTotal },
      { label: 'Variable cost', amount: session.variableCostTotal },
    ],
    createdBy: { name: session.ownerName },
  };
};

export const createSession = async (data) => {
  const slotId = data.slotId ?? data.slot_id ?? data.slotIds?.[0];

  if (!slotId) {
    throw new Error('Select an available slot.');
  }

  const result = await mutate(
    api.post('/sharing/sessions', {
      slot_id: Number(slotId),
      session_title: data.title ?? data.session_title ?? null,
      fixed_cost_total: Number(data.fixedCostTotal ?? 0),
      variable_cost_total: Number(data.variableCostTotal ?? 0),
      max_participants: Number(data.maxParticipants ?? 4),
    }),
    'sessions',
    'slots'
  );

  return {
    ...result,
    id: result?.session_id,
    sessionId: result?.session_id,
    status: result?.status || 'Open',
  };
};

export const joinSession = async (id, data = {}) => {
  const hours = Number(data.requestedHours ?? data.requested_hours ?? 1);

  if (!Number.isFinite(hours) || hours <= 0) {
    throw new Error('Enter a valid requested number of hours.');
  }

  return mutate(
    api.post(`/sharing/sessions/${id}/join`, {
      requested_minutes: hours * 60,
      crop_profile_id:
        data.cropProfileId !== undefined && data.cropProfileId !== null
          ? Number(data.cropProfileId) || null
          : null,
    }),
    'sessions'
  );
};

export const runFairTurn = async (id) => {
  const session = await getSession(id);
  const result = await mutate(
    api.post(`/sharing/sessions/${id}/allocate`),
    'sessions',
    'allocations'
  );

  return mapAllocation(result, session);
};

export const confirmParticipantUsage = async (participantId) => {
  if (!participantId) {
    throw new Error('Participant ID is required to confirm a usage report.');
  }
  return mutate(
    api.post(`/sharing/participants/${participantId}/usage/confirm`),
    'sessions',
    'allocations',
    'usage',
    'costReports'
  );
};

const unsupported = (action) => {
  throw new Error(`${action} is not supported by the current backend.`);
};

export const approveSession = () => unsupported('Approve session');
export const declineSession = () => unsupported('Decline session');
export const leaveSession = () => unsupported('Leave session');
export const cancelSession = () => unsupported('Cancel session');
