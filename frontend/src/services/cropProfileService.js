import { env } from '../config/env';
import * as mock from './mock/cropProfile.mock';
import * as remote from './api/cropProfile.api';

/**
 * Crop profiles service – the ONLY module components should import for this data.
 *
 * VITE_USE_MOCK_DATA=true  → services/mock/ (in-browser demo data, no network)
 * VITE_USE_MOCK_DATA=false → services/api/  (Axios → FastAPI at VITE_API_BASE_URL)
 * Both implementations expose the same functions and return Promises.
 *
 * Request bodies / response fields marked here describe what the UI uses today. Exact
 * backend methods, paths and schemas are PENDING BACKEND CONFIRMATION (BACKEND_INTEGRATION.md).
 *
 *  getMyCropProfiles
 *    purpose:  Farmer's crop profiles
 *    input:    –
 *    output:   profile[]
 *    endpoint: GET /crop-profiles  (pending backend confirmation)
 *
 *  getCropProfile
 *    purpose:  One profile
 *    input:    id
 *    output:   profile
 *    endpoint: GET /crop-profiles/{id}  (pending backend confirmation)
 *
 *  createCropProfile
 *    purpose:  Create
 *    input:    { name, cropType, variety, fieldAreaAcres, sowingDate, growthStage, soilType, irrigationMethod, lastIrrigationDate, notes }
 *    output:   profile
 *    endpoint: POST /crop-profiles  (pending backend confirmation)
 *
 *  updateCropProfile
 *    purpose:  Edit
 *    input:    id, partial profile
 *    output:   profile
 *    endpoint: PATCH /crop-profiles/{id}  (pending backend confirmation)
 *
 *  deleteCropProfile
 *    purpose:  Delete
 *    input:    id
 *    output:   true
 *    endpoint: DELETE /crop-profiles/{id}  (pending backend confirmation)
 */

const impl = env.useMockData ? mock : remote;

export const cropProfileService = {
  getMyCropProfiles: (...args) => impl.getMyCropProfiles(...args),
  getCropProfile: (...args) => impl.getCropProfile(...args),
  createCropProfile: (...args) => impl.createCropProfile(...args),
  updateCropProfile: (...args) => impl.updateCropProfile(...args),
  deleteCropProfile: (...args) => impl.deleteCropProfile(...args),
};
