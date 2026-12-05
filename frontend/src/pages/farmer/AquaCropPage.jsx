import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Droplets, FlaskConical, History, Sprout } from 'lucide-react';
import { Badge, Button, Card, EmptyState, PageHeader, errorMessage } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { aquaCropService } from '../../services/aquaCropService';
import { cropProfileService } from '../../services/cropProfileService';

const number = (value, digits = 2) =>
  value === null || value === undefined || value === ''
    ? '—'
    : Number(value).toLocaleString(undefined, { maximumFractionDigits: digits });

function Metric({ label, value, unit = '' }) {
  return (
    <div className="detail-panel">
      <p className="text-xs muted">{label}</p>
      <p className="faircost__big">{number(value)} {unit}</p>
    </div>
  );
}

function SimulationResult({ result }) {
  if (!result) {
    return (
      <EmptyState
        icon={Droplets}
        title="No simulation yet"
        message="Select a crop profile and run the AquaCrop model to view its results."
      />
    );
  }

  const seasonal = result.seasonal_results ?? {};
  const field = result.field_results ?? {};
  const weather = result.weather ?? result.model_metadata?.weather ?? null;
  const daily = result.daily_results ?? result.daily_summary ?? null;
  const dailyRecords = Array.isArray(daily?.records) ? daily.records : [];
  const latestDaily = dailyRecords.length ? dailyRecords[dailyRecords.length - 1] : null;
  const metrics = [
    ['Dry yield', field.total_dry_yield_ton, 'ton'],
    ['Fresh yield', field.total_fresh_yield_ton, 'ton'],
    ['Biomass', field.total_biomass_ton, 'ton'],
    ['Irrigation water', field.total_irrigation_water_m3, 'm³'],
    ['Rainfall water', field.total_rainfall_water_m3, 'm³'],
    ['Crop transpiration', field.total_crop_transpiration_water_m3, 'm³'],
  ];

  return (
    <div className="stack">
      <div className="decision decision--green">
        <Droplets size={30} aria-hidden="true" />
        <div className="stack-sm">
          <div className="row wrap">
            <p className="decision__title">Simulation {result.status ?? 'Completed'}</p>
            <Badge variant="green">{result.status ?? 'Completed'}</Badge>
          </div>

          {weather && (
            <Card title="Weather">
              <div className="crop-grid">
                <Metric label="Weather source" value={weather.source ?? '—'} />
                {weather.location && <Metric label="Location" value={weather.location} />}
                {weather.first_date && <Metric label="Weather start" value={weather.first_date} />}
                {weather.last_date && <Metric label="Weather end" value={weather.last_date} />}
              </div>
            </Card>
          )}
          <p className="text-sm muted">
            Simulation ID: {result.simulation_id ?? 'Historical run'}
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        {metrics.map(([label, value, unit]) => (
          <Metric key={label} label={label} value={value} unit={unit} />
        ))}
      </div>

      <Card title="Seasonal AquaCrop results">
        <div className="crop-grid">
          <Metric label="Dry yield per hectare" value={seasonal.dry_yield_ton_per_ha} unit="ton/ha" />
          <Metric label="Fresh yield per hectare" value={seasonal.fresh_yield_ton_per_ha} unit="ton/ha" />
          <Metric label="Biomass per hectare" value={seasonal.biomass_ton_per_ha} unit="ton/ha" />
          <Metric label="Harvest index" value={seasonal.harvest_index_percent} unit="%" />
          <Metric label="Crop transpiration" value={seasonal.crop_transpiration_mm} unit="mm" />
          <Metric label="Irrigation applied" value={seasonal.irrigation_mm} unit="mm" />
        </div>
      </Card>

      {result.interpretation && (
        <div className="info-note">
          <FlaskConical size={16} aria-hidden="true" />
          <div>
            <p className="fw-600">Model interpretation</p>
            <p className="text-sm">{result.interpretation}</p>
          </div>
        </div>
      )}

      {field.conversion_notes && (
        <p className="text-xs muted">
          {typeof field.conversion_notes === 'object'
            ? Object.values(field.conversion_notes).filter(Boolean).join(' · ')
            : field.conversion_notes}
        </p>
      )}

      {daily && (
        <Card title="Daily summary">
          <div className="crop-grid">
            <Metric label="Available records" value={daily.record_count ?? dailyRecords.length} />
            <Metric label="First date" value={daily.first_date ?? '—'} />
            <Metric label="Last date" value={daily.last_date ?? '—'} />
          </div>
          {latestDaily && (
            <p className="text-xs muted" style={{ marginTop: 8 }}>
              Latest: stage {latestDaily.crop_stage ?? '—'} · transpiration ratio {latestDaily.transpiration_ratio_percent ?? '—'}%
            </p>
          )}
        </Card>
      )}
    </div>
  );
}

export default function AquaCropPage() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [profiles, setProfiles] = useState([]);
  const [profileId, setProfileId] = useState(params.get('profile') ?? '');
  const [history, setHistory] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const selectedProfile = profiles.find((p) => String(p.id) === String(profileId));

  const loadProfiles = async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await cropProfileService.getMyCropProfiles();
      setProfiles(rows);
      setProfileId((current) =>
        rows.some((p) => String(p.id) === String(current))
          ? current
          : String(rows[0]?.id ?? '')
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async (id) => {
    if (!id) {
      setHistory([]);
      setResult(null);
      return;
    }
    try {
      const rows = await aquaCropService.getSimulationHistory(id);
      setHistory(rows);
      const latest = rows.find((item) =>
        (item.SimulationStatus ?? item.simulation_status) === 'Completed'
      );
      if (latest) {
        await openHistory(latest);
      } else {
        setResult(null);
      }
    } catch (err) {
      setHistory([]);
      setResult(null);
      toast.error(errorMessage(err));
    }
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  useEffect(() => {
    setResult(null);
    loadHistory(profileId);
  }, [profileId]);

  const simulate = async () => {
    if (!profileId) return;
    setBusy(true);
    try {
      const response = await aquaCropService.runSimulation(profileId);
      setResult(response);
      await loadHistory(profileId);
      toast.success('AquaCrop simulation completed.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const openHistory = async (item) => {
    try {
      const id = item.SimulationID ?? item.simulation_id;
      const details = await aquaCropService.getSimulationDetails(id);
      const storedSeasonal = details.seasonal_results ?? {};
      const normalizedSeasonal = storedSeasonal.per_hectare ?? storedSeasonal;
      const normalizedField =
        storedSeasonal.field_totals ??
        details.field_results ??
        details.model_metadata?.field_metrics ??
        {};

      setResult({
        ...details,
        simulation_id: id,
        status: item.SimulationStatus ?? 'Completed',
        seasonal_results: normalizedSeasonal,
        field_results: normalizedField,
        interpretation:
          details.interpretation ?? details.model_metadata?.interpretation,
      });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="AquaCrop Insights"
        description="Run the FAO AquaCrop model using your saved crop profile and field conditions."
      />

      {loading ? (
        <Card><p className="muted">Loading crop profiles...</p></Card>
      ) : error ? (
        <Card>
          <p className="text-sm">{error}</p>
          <Button onClick={loadProfiles}>Try again</Button>
        </Card>
      ) : profiles.length === 0 ? (
        <Card>
          <EmptyState
            icon={Sprout}
            title="Add a crop profile first"
            message="AquaCrop requires crop, soil, field area, location and simulation dates."
            action={<Link to="/farmer/crops" className="btn btn--primary btn--md">Add crop profile</Link>}
          />
        </Card>
      ) : (
        <div className="grid grid-main-side" style={{ alignItems: 'start' }}>
          <Card title="AquaCrop model results" icon={Droplets}>
            <SimulationResult result={result} />
          </Card>

          <div className="stack">
            <Card title="Select crop profile" icon={Sprout}>
              <label className="field__label" htmlFor="aquacrop-profile">Crop profile</label>
              <select
                id="aquacrop-profile"
                className="input"
                value={profileId}
                onChange={(event) => setProfileId(event.target.value)}
              >
                {profiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.name} — {profile.cropType}
                  </option>
                ))}
              </select>

              {selectedProfile && (
                <div className="stack-sm" style={{ marginTop: 12 }}>
                  <p className="text-sm muted">
                    {selectedProfile.fieldAreaAcres} acres · {selectedProfile.soilType}
                  </p>
                  <p className="text-xs muted">
                    Location: {selectedProfile.locationLabel}
                  </p>
                  <p className="text-xs muted">
                    Sowing date: {selectedProfile.sowingDate}
                  </p>
                </div>
              )}
            </Card>

            <Button icon={Droplets} loading={busy} disabled={!profileId || busy} onClick={simulate}>
              Run AquaCrop simulation
            </Button>

            <div className="info-note">
              <FlaskConical size={16} aria-hidden="true" />
              <p className="text-sm">
                Results are model estimates, not field measurements or guaranteed yields.
                AquaCrop uses the saved crop profile and its configured weather data.
              </p>
            </div>

            {history.length > 0 && (
              <Card title="Previous simulations" icon={History}>
                <ul className="list-plain">
                  {history.slice(0, 8).map((item) => {
                    const id = item.SimulationID ?? item.simulation_id;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          className="link-btn list-plain__main"
                          style={{ textAlign: 'start' }}
                          onClick={() => openHistory(item)}
                        >
                          <span className="fw-600">{item.CropName ?? selectedProfile?.cropType ?? 'Crop simulation'}</span>
                          <span className="text-xs muted" style={{ display: 'block' }}>
                            {item.CreatedAt ? new Date(item.CreatedAt).toLocaleString() : 'Previous run'}
                          </span>
                        </button>
                        <Badge variant={item.SimulationStatus === 'Completed' ? 'green' : 'yellow'}>
                          {item.SimulationStatus ?? 'Unknown'}
                        </Badge>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
