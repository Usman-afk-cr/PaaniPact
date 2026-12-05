import { env } from '../config/env';
import * as mock from './mock/aquaCrop.mock';
import * as remote from './api/aquaCrop.api';

const impl = env.useMockData ? mock : remote;

export const aquaCropService = {
  runSimulation: (...args) => impl.runSimulation(...args),
  getSimulationHistory: (...args) => impl.getSimulationHistory(...args),
  getSimulationDetails: (...args) => impl.getSimulationDetails?.(...args),
};
