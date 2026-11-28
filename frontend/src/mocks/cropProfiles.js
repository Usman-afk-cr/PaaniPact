import { daysFromToday, hoursAgo } from './seedUtils';

/** MOCK DATA – farmers' crop profiles (crop type, field area, growth stage …). */
const profile = (id, farmerN, name, cropType, extra) => ({
  id,
  farmerId: `user-farmer-${farmerN}`,
  name,
  cropType,
  variety: '',
  soilType: 'Loam',
  irrigationMethod: 'Flood',
  notes: '',
  createdAt: hoursAgo(24 * 30),
  ...extra,
});

export const cropProfilesSeed = [
  profile('CP-1', 1, 'Wheat – Field A', 'Wheat', { variety: 'Akbar-2019', fieldAreaAcres: 12, sowingDate: daysFromToday(-24), growthStage: 'Initial', lastIrrigationDate: daysFromToday(-12), notes: 'Sown with drill. First irrigation done.' }),
  profile('CP-2', 1, 'Cotton – Field C', 'Cotton', { variety: 'FH-142', fieldAreaAcres: 10, sowingDate: daysFromToday(-196), growthStage: 'Late season', soilType: 'Sandy loam', irrigationMethod: 'Furrow', lastIrrigationDate: daysFromToday(-14), notes: 'Last picking pending.' }),
  profile('CP-3', 1, 'Potato – Ridge plot', 'Potato', { variety: 'Cardinal', fieldAreaAcres: 4, sowingDate: daysFromToday(-38), growthStage: 'Development', soilType: 'Sandy loam', irrigationMethod: 'Furrow', lastIrrigationDate: daysFromToday(-4) }),
  profile('CP-4', 1, 'Sugarcane – Field E', 'Sugarcane', { variety: 'CPF-253', fieldAreaAcres: 9, sowingDate: daysFromToday(-255), growthStage: 'Mid-season', lastIrrigationDate: daysFromToday(-9) }),
  profile('CP-5', 2, 'Sugarcane – canal side', 'Sugarcane', { fieldAreaAcres: 15, sowingDate: daysFromToday(-240), growthStage: 'Mid-season', lastIrrigationDate: daysFromToday(-8) }),
  profile('CP-6', 2, 'Wheat – home field', 'Wheat', { fieldAreaAcres: 8, sowingDate: daysFromToday(-20), growthStage: 'Initial', lastIrrigationDate: daysFromToday(-10) }),
  profile('CP-7', 3, 'Potato – east plot', 'Potato', { fieldAreaAcres: 5, sowingDate: daysFromToday(-42), growthStage: 'Development', soilType: 'Sandy loam', lastIrrigationDate: daysFromToday(-6) }),
  profile('CP-8', 4, 'Fodder – berseem', 'Fodder', { fieldAreaAcres: 3, sowingDate: daysFromToday(-30), growthStage: 'Development', soilType: 'Clay loam', lastIrrigationDate: daysFromToday(-7) }),
];
