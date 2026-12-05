import { api, mutate } from '../api';

const mapTubewell = (w) => {
  const active = w.IsActive ?? w.is_active ?? true;
  const verification = w.VerificationStatus ?? w.verification_status ?? 'Pending';

  return {
    ...w,
    id: String(w.TubewellID ?? w.tubewell_id ?? w.id),
    name: w.Title ?? w.name ?? w.title ?? 'Tubewell',
    address: w.Address ?? w.address ?? '',
    lat: Number(w.Latitude ?? w.latitude ?? w.lat ?? 0),
    lng: Number(w.Longitude ?? w.longitude ?? w.lng ?? 0),
    pricePerHour: Number(w.HourlyRate ?? w.hourly_rate ?? w.pricePerHour ?? 0),
    verificationStatus: verification,
    isListed: Boolean(active),
    isActive: Boolean(active),
    status: active ? 'Available' : 'Unavailable',
    availability: active ? 'Available' : 'Unavailable',
    operatingHours: {
      open: w.OpenTime ?? w.open_time ?? w.operatingHours?.open ?? '06:00',
      close: w.CloseTime ?? w.close_time ?? w.operatingHours?.close ?? '20:00',
    },
    openSlotCount: Number(w.OpenSlotCount ?? w.open_slot_count ?? 0),
    distanceKm: Number(w.DistanceKM ?? w.distance_km ?? 0),
  };
};

export const getNearbyTubewells = async (params = {}) => {
  const response = await api.get('/tubewells/nearby', {
    params: {
      latitude: params.lat ?? params.latitude ?? 33.6844,
      longitude: params.lng ?? params.longitude ?? 73.0479,
      radius_km: params.radiusKm ?? 15,
      max_hourly_rate: params.maxPrice ?? undefined,
    },
  });

  return (response?.tubewells ?? []).map(mapTubewell);
};

export const getTubewell = async (id) => {
  const response = await api.get(`/tubewells/${id}`);
  return mapTubewell(response);
};

export const getMyTubewells = async () => {
  const response = await api.get('/tubewells/my');
  return (response?.tubewells ?? []).map(mapTubewell);
};

export const createTubewell = async (data) => {
  return mutate(api.post('/tubewells/', {
    title: data.name ?? data.title,
    address: data.address,
    latitude: Number(data.lat ?? data.latitude),
    longitude: Number(data.lng ?? data.longitude),
    hourly_rate: Number(data.pricePerHour ?? data.hourly_rate),
  }), 'tubewells');
};

export const updateTubewell = async (id, data) => {
  const availability =
    data.availability ??
    data.status ??
    (data.isListed !== undefined
      ? (data.isListed ? 'Available' : 'Unavailable')
      : undefined);

  if (availability === 'Available' || availability === 'Unavailable' || availability === 'Under maintenance') {
    return mutate(
      api.patch(`/tubewells/${id}/availability`, { availability }),
      'tubewells',
      'slots',
    );
  }

  return mutate(
    api.put(`/tubewells/${id}`, {
      title: data.name ?? data.title,
      address: data.address,
      latitude: Number(data.lat ?? data.latitude),
      longitude: Number(data.lng ?? data.longitude),
      hourly_rate: Number(data.pricePerHour ?? data.hourly_rate),
    }),
    'tubewells',
  );
};

export const deleteTubewell = (id) =>
  mutate(api.delete(`/tubewells/${id}`), 'tubewells', 'slots');



