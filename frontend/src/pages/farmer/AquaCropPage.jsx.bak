import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CloudRain, Droplets, FlaskConical, Gauge, History, MapPin, Sprout, Timer, Wallet } from 'lucide-react';
import { Badge, Button, Card, DataState, DemoTag, EmptyState, FormField, PageHeader, SegmentedControl, SelectInput, errorMessage } from '../../components/ui';
import { SoilWaterChart } from '../../components/charts/SoilWaterChart';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { aquaCropService } from '../../services/aquaCropService';
import { cropProfileService } from '../../services/cropProfileService';
import { tubewellService } from '../../services/tubewellService';
import { BADGE_VARIANTS, SOIL_MOISTURE_OBSERVATIONS } from '../../utils/constants';
import { formatDateTime, formatLiters, formatNumber, formatPKR } from '../../utils/format';

const TONE = { green: 'green', yellow: 'yellow', red: 'red' };

function Result({ run }) {
  const r = run.result;
  const tone = TONE[BADGE_VARIANTS[r.decision]] ?? 'green';
  return (
    <div className="stack">
      <div className={`decision decision--${tone}`}>
        <Droplets size={36} aria-hidden="true" />
        <div className="stack-sm">
          <div className="row wrap">
            <p className="decision__title">{r.decision}</p>
            <DemoTag>DEMO SIMULATION</DemoTag>
          </div>
          <p className="text-sm">
            {r.irrigateInDays === 0
              ? `Soil water is about ${r.currentSoilWaterPct}% – below the 50% threshold for this crop.`
              : r.irrigateInDays
                ? `Soil water is projected to fall below 50% in about ${r.irrigateInDays} day(s).`
                : 'Soil water stays above the 50% threshold for the next 14 days.'}
          </p>
          <p className="text-xs muted">
            {run.cropLabel} · run {formatDateTime(run.createdAt)}
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="detail-panel">
          <p className="text-xs muted">Recommended depth</p>
          <p className="faircost__big">{r.recommendedDepthMm ? `${r.recommendedDepthMm} mm` : '—'}</p>
        </div>
        <div className="detail-panel">
          <p className="text-xs muted">Water volume</p>
          <p className="faircost__big">{r.volumeLitres ? formatLiters(r.volumeLitres) : '—'}</p>
        </div>
        <div className="detail-panel">
          <p className="text-xs muted">Pumping time</p>
          <p className="faircost__big">{r.pumpingHours ? `${r.pumpingHours} h` : '—'}</p>
          {run.inputs.tubewellName && <p className="text-xs muted">at {run.inputs.tubewellName}</p>}
        </div>
        <div className="detail-panel">
          <p className="text-xs muted">Estimated cost</p>
          <p className="faircost__big">{r.estimatedCost ? formatPKR(r.estimatedCost) : '—'}</p>
        </div>
        <div className="detail-panel">
          <p className="text-xs muted">Crop water use</p>
          <p className="faircost__big">{r.etcMmPerDay} mm/day</p>
        </div>
        <div className="detail-panel">
          <p className="text-xs muted">Yield index (no / with irrigation)</p>
          <p className="faircost__big">
            {r.yieldIndexWithout} / {r.yieldIndexWith}
          </p>
        </div>
      </div>

      <SoilWaterChart projection={r.projection} />

      <div className="info-note">
        <FlaskConical size={16} aria-hidden="true" />
        <div>
          <p className="fw-600">Demo simulation – not scientifically validated</p>
          <p>A simplified soil-water balance used to demonstrate the workflow. It will be replaced by the backend AquaCrop model. Assumptions: {r.assumptions.join('; ')}.</p>
        </div>
      </div>

      {r.decision !== 'Water appears sufficient' && (
        <div className="row wrap">
          <Link to={run.inputs.tubewellId ? `/farmer/tubewells/${run.inputs.tubewellId}` : '/farmer/find'} className="btn btn--primary btn--md">
            <MapPin size={16} aria-hidden="true" /> Book irrigation {r.pumpingHours ? `(~${Math.ceil(r.pumpingHours)} h)` : ''}
          </Link>
        </div>
      )}
    </div>
  );
}

/** Farmer workflow: crop details → field conditions → water need → action. */
export default function AquaCropPage() {
  const toast = useToast();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [inputs, setInputs] = useState({ cropProfileId: params.get('profile') ?? '', soilMoisture: '', et0: '', rainfallLast7DaysMm: '', tubewellId: '' });
  const [run, setRun] = useState(null);
  const [busy, setBusy] = useState(false);

  const setup = useAsync(
    () =>
      Promise.all([cropProfileService.getMyCropProfiles(), aquaCropService.getSimulationDefaults(), tubewellService.getNearbyTubewells({ lat: user.farmLocation?.lat, lng: user.farmLocation?.lng, status: 'Available' }), aquaCropService.getSimulationHistory()]).then(
        ([profiles, defaults, tubewells, history]) => ({ profiles, defaults, tubewells, history }),
      ),
    [user.id],
    { refreshOn: ['cropProfiles', 'aquacropRuns'] },
  );

  useEffect(() => {
    if (!setup.data) return;
    setInputs((v) => ({
      ...v,
      cropProfileId: v.cropProfileId || setup.data.profiles[0]?.id || '',
      et0: v.et0 === '' ? setup.data.defaults.et0 : v.et0,
      rainfallLast7DaysMm: v.rainfallLast7DaysMm === '' ? setup.data.defaults.rainfallLast7DaysMm : v.rainfallLast7DaysMm,
      tubewellId: v.tubewellId || setup.data.tubewells[0]?.id || '',
    }));
  }, [setup.data]);

  const simulate = async () => {
    setBusy(true);
    try {
      const result = await aquaCropService.runSimulation({ ...inputs, rainfallForecastMm: setup.data.defaults.rainfallForecastMm, tubewellId: inputs.tubewellId || null });
      setRun(result);
      toast.success('Simulation complete (demo).');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const set = (key) => (e) => setInputs((v) => ({ ...v, [key]: e.target.value }));
  const profile = setup.data?.profiles.find((p) => p.id === inputs.cropProfileId);
  const latest = run ?? setup.data?.history[0];

  return (
    <div className="page">
      <PageHeader title="AquaCrop Insights" description="Estimate whether your field needs irrigation and how long to pump." actions={<DemoTag>DEMO SIMULATION</DemoTag>} />
      <DataState loading={setup.loading} error={setup.error} onRetry={setup.reload} isEmpty={setup.data?.profiles.length === 0} empty={<Card><EmptyState icon={Sprout} title="Add a crop profile first" message="AquaCrop needs your crop, growth stage, soil and field area." action={<Link to="/farmer/crops" className="btn btn--primary btn--md">Add crop profile</Link>} /></Card>}>
        {() => (
          <div className="grid grid-main-side" style={{ alignItems: 'start' }}>
            <Card title="Result" icon={Gauge}>
              {latest ? <Result run={latest} /> : <EmptyState icon={Droplets} title="No simulation yet" message="Fill in the field conditions and press “Run simulation”." />}
            </Card>

            <div className="stack">
              <Card title="1. Crop details" icon={Sprout}>
                <FormField label="Crop profile">{(p) => <SelectInput {...p} value={inputs.cropProfileId} onChange={set('cropProfileId')} options={setup.data.profiles.map((c) => ({ value: c.id, label: c.name }))} />}</FormField>
                {profile && (
                  <p className="text-sm muted" style={{ marginTop: 8 }}>
                    {profile.growthStage} stage · {profile.fieldAreaAcres} acres · {profile.soilType} · {profile.irrigationMethod}
                  </p>
                )}
              </Card>
              <Card title="2. Field conditions" icon={CloudRain}>
                <div className="stack">
                  <div>
                    <p className="field__label">Soil moisture you observed</p>
                    <SegmentedControl label="Soil moisture" value={inputs.soilMoisture} onChange={(v) => setInputs((x) => ({ ...x, soilMoisture: v }))} options={SOIL_MOISTURE_OBSERVATIONS.map((o) => ({ value: o, label: o }))} />
                    <p className="text-xs muted" style={{ marginTop: 6 }}>Squeeze a handful of soil from root depth: crumbles = Dry, holds shape = Moist, sticky = Wet.</p>
                  </div>
                  <div className="form-grid">
                    <FormField label="Rainfall, last 7 days (mm)" hint="Pre-filled from demo weather">
                      {(p) => <input {...p} className="input" type="number" min="0" step="0.5" value={inputs.rainfallLast7DaysMm} onChange={set('rainfallLast7DaysMm')} />}
                    </FormField>
                    <FormField label="ET0 (mm/day)" hint="Reference evapotranspiration">
                      {(p) => <input {...p} className="input" type="number" min="0.5" max="12" step="0.1" value={inputs.et0} onChange={set('et0')} />}
                    </FormField>
                  </div>
                  <p className="text-xs muted">Next 14 days of forecast rain ({formatNumber(setup.data.defaults.rainfallForecastMm.reduce((s, r) => s + r, 0))} mm) are included automatically.</p>
                </div>
              </Card>
              <Card title="3. Tubewell for pumping estimate" icon={Timer}>
                <FormField label="Tubewell" hint="Converts water depth into pumping hours and cost">
                  {(p) => <SelectInput {...p} value={inputs.tubewellId} onChange={set('tubewellId')} options={setup.data.tubewells.map((t) => ({ value: t.id, label: `${t.name} · ${t.flowRateCusec} cusec · ${formatPKR(t.pricePerHour)}/h` }))} placeholder="No tubewell" />}
                </FormField>
              </Card>
              <Button icon={Droplets} loading={busy} onClick={simulate} disabled={!inputs.soilMoisture || !inputs.cropProfileId} className="btn--block">
                Run simulation
              </Button>
              {!inputs.soilMoisture && <p className="text-xs muted">Select the soil moisture to continue.</p>}

              {setup.data.history.length > 0 && (
                <Card title="Previous runs" icon={History}>
                  <ul className="list-plain">
                    {setup.data.history.slice(0, 6).map((h) => (
                      <li key={h.id}>
                        <button type="button" className="link-btn list-plain__main" style={{ textAlign: 'start' }} onClick={() => setRun(h)}>
                          <span className="fw-600">{h.cropLabel}</span>
                          <span className="text-xs muted" style={{ display: 'block' }}>
                            {formatDateTime(h.createdAt)} · soil {h.inputs.soilMoisture}
                          </span>
                        </button>
                        <Badge value={h.result.decision} />
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              <p className="row text-xs muted">
                <Wallet size={12} aria-hidden="true" /> Costs use the selected tubewell's hourly price.
              </p>
            </div>
          </div>
        )}
      </DataState>
    </div>
  );
}
