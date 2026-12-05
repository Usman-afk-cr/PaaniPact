import { api, mutate } from '../api';

const mapBooking = (b) => {
  const start = new Date(b.RequestedStart ?? b.requested_start);
  const end = new Date(b.RequestedEnd ?? b.requested_end);
  const status = b.BookingStatus ?? b.booking_status ?? 'Pending';
  return {
    ...b,
    id: String(b.BookingID ?? b.booking_id),
    slotIds: [String(b.SlotID ?? b.slot_id)],
    tubewellId: String(b.TubewellID ?? b.tubewell_id),
    tubewellName: b.TubewellTitle ?? b.tubewell ?? '',
    farmerName: b.FarmerName ?? '',
    farmerPhone: b.FarmerPhone ?? '',
    ownerName: b.OwnerName ?? '',
    ownerPhone: b.OwnerPhone ?? '',
    date: start.toISOString().slice(0, 10),
    startTime: start.toTimeString().slice(0, 5),
    endTime: end.toTimeString().slice(0, 5),
    hours: Math.max(0, (end - start) / 3600000),
    pricePerHour: Number(b.AgreedRate ?? b.agreed_hourly_rate ?? 0),
    status,
    estimatedCost: Number(b.AgreedRate ?? 0) * Math.max(0, (end - start) / 3600000),
  };
};

export const createBooking = async ({ slotIds = [] }) => {
  if (slotIds.length !== 1) {
    throw new Error('Backend currently supports one availability slot per booking. Select one slot at a time.');
  }

  const response = await mutate(
    api.post('/bookings/', { slot_id: Number(slotIds[0]) }),
    'bookings',
    'slots'
  );

  return {
    ...response,
    id: String(response?.booking_id ?? response?.BookingID ?? ''),
    tubewellName: response?.tubewell ?? response?.TubewellTitle ?? '',
    ownerName: response?.owner_name ?? response?.ownerName ?? 'the tubewell owner',
  };
};

export const getMyBookings = async () => {
  const response = await api.get('/bookings/my');
  return (response?.bookings ?? []).map(mapBooking);
};

export const getOwnerBookings = async () => {
  const response = await api.get('/bookings/owner');
  return (response?.bookings ?? []).map(mapBooking);
};

export const getBooking = async (id) => {
  const bookings = [...await getMyBookings(), ...await getOwnerBookings()];
  const booking = bookings.find((b) => String(b.id) === String(id));
  if (!booking) throw new Error('Booking not found.');
  return booking;
};

export const acceptBooking = (id) => mutate(
  api.post(`/bookings/${id}/respond`, { decision: 'Confirmed' }),
  'bookings', 'slots',
);

export const rejectBooking = (id) => mutate(
  api.post(`/bookings/${id}/respond`, { decision: 'Rejected' }),
  'bookings', 'slots',
);

export const cancelBooking = (id) => mutate(
  api.post(`/bookings/${id}/cancel`),
  'bookings', 'slots',
);

export const completeBooking = (id) => mutate(
  api.post(`/bookings/${id}/complete`),
  'bookings', 'usage',
);

