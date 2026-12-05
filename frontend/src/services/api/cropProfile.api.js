import { api, mutate } from '../api';

const CROP_TO_ENGINE = {
  Wheat: 'Wheat',
  Rice: 'PaddyRice',
  Cotton: 'Cotton',
  Maize: 'Maize',
  Sugarcane: 'SugarCane',
  Potato: 'Potato',
};

const ENGINE_TO_CROP = Object.fromEntries(
  Object.entries(CROP_TO_ENGINE).map(([label, value]) => [value.toLowerCase(), label])
);

const SOIL_TO_ENGINE = {
  'Sandy loam': 'SandyLoam',
  Loam: 'Loam',
  'Clay loam': 'ClayLoam',
  Clay: 'Clay',
};

const ENGINE_TO_SOIL = {
  sandyloam: 'Sandy loam',
  loam: 'Loam',
  clayloam: 'Clay loam',
  clay: 'Clay',
};

const ACRES_PER_HECTARE = 2.4710538147;

function dateOnly(value) {
  if (!value) return '';
  if (typeof value === 'string') return value.slice(0, 10);
  return new Date(value).toISOString().slice(0, 10);
}

function normalizeProfile(row = {}) {
  const cropEngine = String(row.CropName ?? row.crop_name ?? '');
  const soilEngine = String(row.SoilProfile ?? row.soil_profile ?? '');
  const cropType = ENGINE_TO_CROP[cropEngine.toLowerCase()] ?? cropEngine;
  const soilType = ENGINE_TO_SOIL[soilEngine.toLowerCase()] ?? soilEngine;
  const areaHa = Number(row.FieldAreaHa ?? row.field_area_ha ?? 0);
  const latitude = Number(row.Latitude ?? row.latitude);
  const longitude = Number(row.Longitude ?? row.longitude);

  return {
    id: String(row.CropProfileID ?? row.crop_profile_id ?? row.id ?? ''),
    name: `${cropType} field`,
    cropType,
    fieldAreaAcres: Number((areaHa * ACRES_PER_HECTARE).toFixed(3)),
    soilType,
    latitude,
    longitude,
    farmPoint: { lat: latitude, lng: longitude },
    locationLabel: row.LocationLabel ?? row.location_label ?? '',
    sowingDate: dateOnly(row.SowingDate ?? row.sowing_date),
    simulationStartDate: dateOnly(row.SimulationStartDate ?? row.simulation_start_date),
    simulationEndDate: dateOnly(row.SimulationEndDate ?? row.simulation_end_date),
    createdAt: row.CreatedAt ?? row.created_at ?? null,
    updatedAt: row.UpdatedAt ?? row.updated_at ?? null,
  };
}

function toPayload(data) {
  const cropName = CROP_TO_ENGINE[data.cropType];
  const soilProfile = SOIL_TO_ENGINE[data.soilType];
  const latitude = Number(data.farmPoint?.lat);
  const longitude = Number(data.farmPoint?.lng);
  const areaAcres = Number(data.fieldAreaAcres);

  if (!cropName) throw new Error('Please select a crop supported by AquaCrop.');
  if (!soilProfile) throw new Error('Please select a valid soil type.');
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('Please select your field location on the map.');
  }
  if (!Number.isFinite(areaAcres) || areaAcres <= 0) {
    throw new Error('Please enter a valid field area.');
  }

  return {
    crop_name: cropName,
    soil_profile: soilProfile,
    field_area_ha: Number((areaAcres / ACRES_PER_HECTARE).toFixed(6)),
    latitude,
    longitude,
    location_label: String(data.locationLabel ?? '').trim(),
    sowing_date: data.sowingDate,
    simulation_start_date: data.sowingDate,
    simulation_end_date: data.simulationEndDate,
  };
}

export const getMyCropProfiles = async () => {
  const response = await api.get('/crop-profiles/my');
  return (response?.profiles ?? []).map(normalizeProfile);
};

export const getCropProfile = async (id) =>
  normalizeProfile(await api.get(`/crop-profiles/${id}`));

export const createCropProfile = async (data) => {
  const response = await mutate(
    api.post('/crop-profiles/', toPayload(data)),
    'cropProfiles'
  );

  return {
    ...data,
    id: String(response?.crop_profile_id ?? ''),
    name: `${data.cropType} field`,
  };
};

export const updateCropProfile = (id, changes) =>
  mutate(
    api.put(`/crop-profiles/${id}`, toPayload(changes)),
    'cropProfiles'
  );

export const deleteCropProfile = (id) =>
  mutate(api.delete(`/crop-profiles/${id}`), 'cropProfiles');
