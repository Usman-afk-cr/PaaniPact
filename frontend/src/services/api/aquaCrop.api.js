import { api, mutate } from '../api';

export const runSimulation = (profileId) =>
  mutate(api.post(`/crop-profiles/${profileId}/simulate`), 'aquacropRuns');

export const getSimulationHistory = async (profileId) => {
  const response = await api.get(`/crop-profiles/${profileId}/simulations`);
  return response?.simulations ?? [];
};

export const getSimulationDetails = (simulationId) =>
  api.get(`/crop-profiles/simulations/${simulationId}`);
