import { api, mutate } from '../api';

const mapTubewell = (w) => ({
  ...w,
  id: String(w.TubewellID ?? w.tubewell_id ?? w.id),
  name: w.Title ?? w.name ?? w.title,
  address: w.Address ?? w.address ?? '',
  lat: Number(w.Latitude ?? w.latitude ?? w.lat),
  lng: Number(w.Longitude ?? w.longitude ?? w.lng),
  pricePerHour: Number(w.HourlyRate ?? w.hourly_rate ?? w.pricePerHour ?? 0),
  verificationStatus: w.VerificationStatus ?? w.verification_status,
  isListed: w.IsActive ?? w.is_active ?? true,
  distanceKm: Number(w.DistanceKM ?? w.distance_km ?? 0),
});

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
  const response = await getMyTubewells();
  const well = response.find((w) => String(w.id) === String(id));
  if (!well) throw new Error('Tubewell not found. The current backend has no single-tubewell endpoint.');
  return well;
};

export const getMyTubewells = async () => {
  const response = await api.get('/tubewells/my');
  return (response?.tubewells ?? []).map(mapTubewell);
};

export const createTubewell = async (data) => {
  const response = await mutate(api.post('/tubewells/', {
    title: data.name ?? data.title,
    address: data.address,
    latitude: Number(data.lat ?? data.latitude),
    longitude: Number(data.lng ?? data.longitude),
    hourly_rate: Number(data.pricePerHour ?? data.hourly_rate),
  }), 'tubewells');
  return response;
};

export const updateTubewell = async (id, data) => mutate(
  api.put(`/tubewells/${id}`, {
    title: data.name ?? data.title,
    address: data.address,
    latitude: Number(data.lat ?? data.latitude),
    longitude: Number(data.lng ?? data.longitude),
    hourly_rate: Number(data.pricePerHour ?? data.hourly_rate),
  }),
  'tubewells',
);

export const deleteTubewell = (id) =>
  mutate(api.delete(`/tubewells/${id}`), 'tubewells', 'slots');
