import { LITRES_PER_CUSEC_HOUR } from '../../../utils/geo';

/**
 * AquaCrop – DEMO SIMULATION. A simplified soil-water balance for the prototype only.
 * It is NOT the FAO AquaCrop model and is not scientifically validated.
 *
 *  - Crop water use: ETc = ET0 × Kc (Kc by growth stage, adjusted per crop)
 *  - Root-zone storage (TAW) by soil type; irrigation is suggested when depletion passes 50% of TAW
 *  - Starting depletion comes from the farmer's soil observation (Dry 70% … Wet 10%)
 *  - Effective rain = 80% of forecast rainfall
 *  - Water depth → litres → pumping hours at the selected tubewell's flow rate
 *
 * The UI reads only the returned object, so backend AquaCrop output can replace it.
 */

const KC_STAGE = { Initial: 0.4, Development: 0.75, 'Mid-season': 1.1, 'Late season': 0.8, Harvest: 0.5 };
const KC_CROP = { Sugarcane: 1.1, Rice: 1.15, Maize: 1.05, Cotton: 1, Wheat: 1, Potato: 1, Vegetables: 1, Mustard: 0.95, Gram: 0.9, Fodder: 0.95 };
const TAW_MM = { 'Sandy loam': 90, Loam: 140, 'Clay loam': 160, Clay: 180 };
const START_DEPLETION = { Dry: 0.7, 'Slightly moist': 0.5, Moist: 0.3, Wet: 0.1 };
const EFFICIENCY = { Flood: 0.6, Furrow: 0.7, Sprinkler: 0.75, Drip: 0.9 };
const M2_PER_ACRE = 4046.86;
const DAYS = 14;

export function simulateAquaCrop({ profile, soilMoisture, et0, rainfallForecastMm = [], rainfallLast7DaysMm = 0, tubewell = null }) {
  const kc = +((KC_STAGE[profile.growthStage] ?? 0.8) * (KC_CROP[profile.cropType] ?? 1)).toFixed(2);
  const etc = +(et0 * kc).toFixed(2);
  const taw = TAW_MM[profile.soilType] ?? 140;
  const raw = taw * 0.5;
  const startDepletion = (START_DEPLETION[soilMoisture] ?? 0.5) * taw;

  let depletion = startDepletion;
  let thresholdDay = depletion >= raw ? 0 : null;
  let stressDays = 0;
  const projection = [];
  for (let day = 0; day < DAYS; day++) {
    const rain = Number(rainfallForecastMm[day] ?? 0) * 0.8;
    depletion = Math.min(taw, Math.max(0, depletion + etc - rain));
    if (depletion >= raw) {
      stressDays += 1;
      if (thresholdDay === null) thresholdDay = day + 1;
    }
    projection.push({
      day: day + 1,
      soilWaterPct: Math.round((1 - depletion / taw) * 100),
      thresholdPct: 50,
      rainMm: Number(rainfallForecastMm[day] ?? 0),
    });
  }

  let decision = 'Water appears sufficient';
  if (thresholdDay === 0) decision = 'Irrigation needed now';
  else if (thresholdDay !== null && thresholdDay <= 7) decision = 'Irrigation may be needed';

  // Depth needed to refill the root zone on the decision day.
  const depletionAtDecision = thresholdDay === 0 ? startDepletion : thresholdDay ? raw : null;
  const efficiency = EFFICIENCY[profile.irrigationMethod] ?? 0.6;
  const netDepthMm = depletionAtDecision ? Math.round(depletionAtDecision) : 0;
  const grossDepthMm = netDepthMm ? Math.round(netDepthMm / efficiency) : 0;
  const volumeLitres = Math.round(grossDepthMm * Number(profile.fieldAreaAcres || 0) * M2_PER_ACRE);
  const pumpingHours = tubewell?.flowRateCusec && volumeLitres ? +(volumeLitres / (tubewell.flowRateCusec * LITRES_PER_CUSEC_HOUR)).toFixed(1) : null;
  const estimatedCost = pumpingHours && tubewell?.pricePerHour ? Math.round(pumpingHours * tubewell.pricePerHour) : null;

  const yieldIndexWithout = Math.max(40, 100 - stressDays * 3);
  const yieldIndexWith = decision === 'Water appears sufficient' ? yieldIndexWithout : Math.min(100, yieldIndexWithout + stressDays * 2.5);

  return {
    isDemo: true,
    label: 'DEMO SIMULATION',
    decision,
    irrigateInDays: thresholdDay,
    kc,
    etcMmPerDay: etc,
    totalAvailableWaterMm: taw,
    readilyAvailableWaterMm: raw,
    currentSoilWaterPct: Math.round((1 - startDepletion / taw) * 100),
    rainfallLast7DaysMm,
    rainfallNext14DaysMm: +rainfallForecastMm.slice(0, DAYS).reduce((s, r) => s + Number(r || 0), 0).toFixed(1),
    recommendedDepthMm: grossDepthMm,
    netDepthMm,
    applicationEfficiency: efficiency,
    volumeLitres,
    pumpingHours,
    estimatedCost,
    yieldIndexWithout: Math.round(yieldIndexWithout),
    yieldIndexWith: Math.round(yieldIndexWith),
    projection,
    assumptions: [
      `Kc ${kc} for ${profile.cropType} at ${profile.growthStage} stage`,
      `ET0 ${et0} mm/day → crop water use ${etc} mm/day`,
      `${profile.soilType} root zone holds about ${taw} mm; irrigation suggested below 50%`,
      `Soil observed as "${soilMoisture}"`,
      `${profile.irrigationMethod} irrigation efficiency ${Math.round(efficiency * 100)}%`,
    ],
  };
}
