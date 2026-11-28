import { api, mutate } from '../api';

const mapSlot = (s) => {
  const start = new Date(s.StartTime ?? s.start_time);
  const end = new Date(s.EndTime ?? s.end_time);
  return {
    ...s,
    id: String(s.SlotID ?? s.slot_id),
    tubewellId: String(s.TubewellID ?? s.tubewell_id),
    date: start.toISOString().slice(0, 10),
    startTime: start.toTimeString().slice(0, 5),
    endTime: end.toTimeString().slice(0, 5),
    status: s.IsAvailable === false || s.is_available === false ? 'blocked' : 'open',
    state: s.IsAvailable === false || s.is_available === false ? 'blocked' : 'open',
  };
};

export const getSlots = async (tubewellId) => {
  const response = await api.get(`/availability/tubewell/${tubewellId}`);
  return (response?.available_slots ?? []).map(mapSlot);
};

export const addSlots = async ({ tubewellId, dates, startTime, endTime }) => {
  let created = 0;
  let skipped = 0;

  for (const date of dates ?? []) {
    const start = new Date(`${date}T${startTime}:00`);
    const end = new Date(`${date}T${endTime}:00`);
    if (end <= start) throw new Error('End time must be after start time.');

    const response = await api.post('/availability/', {
      tubewell_id: Number(tubewellId),
      start_time: start.toISOString(),
      end_time: end.toISOString(),
    });
    if (response?.slot_id) created += 1;
  }

  await mutate(Promise.resolve(true), 'slots');
  return { created, skipped };
};

export const setSlotStatus = async (id, status) => {
  const slotResponse = await api.get('/availability/my');
  const slot = (slotResponse?.slots ?? []).find((s) => String(s.SlotID) === String(id));
  if (!slot) throw new Error('Availability slot not found.');

  const response = await mutate(api.put(`/availability/${id}`, {
    start_time: slot.StartTime,
    end_time: slot.EndTime,
    is_available: status !== 'blocked',
  }), 'slots');
  return response;
};

export const deleteSlot = (id) => mutate(api.delete(`/availability/${id}`), 'slots');
