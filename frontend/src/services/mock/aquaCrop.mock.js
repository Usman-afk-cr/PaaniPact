import { db } from '../../mocks/store';
import { weatherSeed } from '../../mocks/weather';
import { mockError, nextSequentialId, simulateRequest } from '../../mocks/mockDb';
import { actorOf, requireUser } from '../../mocks/session';
import { simulateAquaCrop } from './simulations/aquaCrop';

/** MOCK AquaCrop service – runs the DEMO SIMULATION and keeps a history of runs. */

/** Suggested inputs from the (mock) weather data. */
export const getSimulationDefaults = () =>
  simulateRequest(() => ({
    et0: 3.2,
    rainfallLast7DaysMm: weatherSeed.rainfallLast7DaysMm,
    rainfallForecastMm: weatherSeed.forecast.map((d) => d.rainfallMm),
    source: 'Demo weather data',
  }));

export const runSimulation = ({ cropProfileId, soilMoisture, et0, rainfallLast7DaysMm, rainfallForecastMm = [], tubewellId = null }) =>
  simulateRequest(() => {
    const farmer = requireUser('farmer');
    const profile = db.cropProfiles.find((p) => p.id === cropProfileId && p.farmerId === farmer.id);
    if (!profile) throw mockError('Select one of your crop profiles.');
    if (!soilMoisture) throw mockError('Select the soil moisture you observed.');
    const tubewell = tubewellId ? db.tubewells.find((t) => t.id === tubewellId) : null;
    const result = simulateAquaCrop({ profile, soilMoisture, et0: Number(et0) || 3.2, rainfallForecastMm, rainfallLast7DaysMm: Number(rainfallLast7DaysMm) || 0, tubewell });
    return db.aquacropRuns.create({
      id: nextSequentialId(db.aquacropRuns.all(), 'AC-', 3),
      farmerId: farmer.id,
      runBy: actorOf(farmer),
      cropProfileId: profile.id,
      cropLabel: profile.name,
      inputs: { soilMoisture, et0: Number(et0) || 3.2, rainfallLast7DaysMm: Number(rainfallLast7DaysMm) || 0, tubewellId, tubewellName: tubewell?.name ?? null },
      result,
    });
  });

export const getSimulationHistory = () =>
  simulateRequest(() => {
    const farmer = requireUser('farmer');
    return db.aquacropRuns.filter((r) => r.farmerId === farmer.id);
  });
