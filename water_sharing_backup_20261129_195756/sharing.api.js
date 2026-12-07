import { api, mutate } from '../api';

export const listSessions = async () => {
  const me = await api.get('/auth/me');
  const role = String(me?.role || me?.user?.role || '').toLowerCase();

  if (role === 'owner') {
    const result = await api.get('/sharing/my-sessions');
    return result?.sessions ?? [];
  }

  const [open, mine] = await Promise.all([
    api.get('/sharing/open'),
    api.get('/sharing/my-participation')
  ]);

  const sessions = [
    ...(open?.sessions ?? []),
    ...(mine?.participations ?? [])
  ];

  return [...new Map(sessions.map(s => [s.session_id ?? s.id, s])).values()];
};

export const getSession = (id) => api.get(`/sharing/sessions/${id}`);

export const createSession = (data) => {
  const slotId = data.slotId ?? data.slot_id ?? data.slotIds?.[0];

  if (!slotId) throw new Error('Select an available slot.');

  return mutate(api.post('/sharing/sessions', {
    slot_id: Number(slotId),
    session_title: data.title ?? data.session_title ?? null,
    fixed_cost_total: Number(data.fixedCostTotal ?? 0),
    variable_cost_total: Number(data.variableCostTotal ?? 0),
    max_participants: Number(data.maxParticipants ?? 4)
  }), 'sessions', 'slots');
};

export const joinSession = (id, data = {}) => {
  const hours = Number(data.requestedHours ?? data.requested_hours ?? 1);
  return mutate(api.post(`/sharing/sessions/${id}/join`, {
    requested_minutes: hours * 60
  }), 'sessions');
};

export const runFairTurn = (id) =>
  mutate(api.post(`/sharing/sessions/${id}/allocate`), 'sessions', 'allocations');

export const recordSessionUsage = async (sessionId, data = {}) => {
  const detail = await api.get(`/sharing/sessions/${sessionId}`);
  const participants = detail?.participants ?? [];

  for (const entry of data.entries ?? []) {
    const participant = participants.find(
      p => String(p.participant_id ?? p.id) === String(entry.participantId ?? entry.farmerId)
    );

    if (!participant) continue;

    await api.post(`/sharing/participants/${participant.participant_id ?? participant.id}/usage`, {
      actual_minutes: Number(entry.hours) * 60,
      notes: entry.notes ?? null
    });
  }

  return mutate(api.post(`/sharing/sessions/${sessionId}/complete`), 'sessions', 'usage');
};

const unsupported = (action) => {
  throw new Error(`${action} is not supported by the current backend.`);
};

export const approveSession = () => unsupported('Approve session');
export const declineSession = () => unsupported('Decline session');
export const leaveSession = () => unsupported('Leave session');
export const cancelSession = () => unsupported('Cancel session');
