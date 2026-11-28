import { db } from '../../mocks/store';
import { mockError, nextSequentialId, simulateRequest } from '../../mocks/mockDb';
import { requireUser } from '../../mocks/session';

/** MOCK crop-profile service (farmer only). */

const clean = (data) => ({ ...data, ...('fieldAreaAcres' in data ? { fieldAreaAcres: Number(data.fieldAreaAcres) } : {}) });

function own(id) {
  const farmer = requireUser('farmer');
  const profile = db.cropProfiles.getById(id);
  if (profile.farmerId !== farmer.id) throw mockError('Crop profile not found.', 404);
  return profile;
}

export const getMyCropProfiles = () =>
  simulateRequest(() => {
    const farmer = requireUser('farmer');
    return db.cropProfiles.filter((p) => p.farmerId === farmer.id).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  });

export const getCropProfile = (id) => simulateRequest(() => own(id));

export const createCropProfile = (data) =>
  simulateRequest(() => {
    const farmer = requireUser('farmer');
    return db.cropProfiles.create({ ...clean(data), id: nextSequentialId(db.cropProfiles.all(), 'CP-', 1), farmerId: farmer.id });
  });

export const updateCropProfile = (id, changes) =>
  simulateRequest(() => {
    own(id);
    const { farmerId: _f, id: _i, ...rest } = clean(changes);
    return db.cropProfiles.update(id, rest);
  });

export const deleteCropProfile = (id) =>
  simulateRequest(() => {
    own(id);
    db.cropProfiles.remove(id);
    return true;
  });
