import { api, mutate } from '../api';

const pad = (value) => String(value).padStart(2, '0');

const formatLocalDateTime = (date, time) => `${date}T${time}:00`;

const mapSlot = (s) => {
  const start = new Date(s.StartTime ?? s.start_time);
  const end = new Date(s.EndTime ?? s.end_time);

  const localDate = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;

  return {
    ...s,
    id: String(s.SlotID ?? s.slot_id),
    tubewellId: String(s.TubewellID ?? s.tubewell_id),
    date: localDate,
    startTime: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
    endTime: `${pad(end.getHours())}:${pad(end.getMinutes())}`,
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

  for (const date of dates ?? []) {
    if (endTime <= startTime) {
      throw new Error('End time must be after start time.');
    }

    const response = await api.post('/availability/', {
      tubewell_id: Number(tubewellId),
      start_time: formatLocalDateTime(date, startTime),
      end_time: formatLocalDateTime(date, endTime),
    });

    if (response?.slot_id) created += 1;
  }

  await mutate(Promise.resolve(true), 'slots');
  return { created, skipped: 0 };
};

export const setSlotStatus = async (id, status) => {
  const slotResponse = await api.get('/availability/my');

  const slot = (slotResponse?.slots ?? []).find(
    (s) => String(s.SlotID ?? s.slot_id) === String(id)
  );

  if (!slot) throw new Error('Availability slot not found.');

  return mutate(api.put(`/availability/${id}`, {
    start_time: slot.StartTime ?? slot.start_time,
    end_time: slot.EndTime ?? slot.end_time,
    is_available: status !== 'blocked',
  }), 'slots');
};

export const deleteSlot = (id) =>
  mutate(api.delete(`/availability/${id}`), 'slots');
