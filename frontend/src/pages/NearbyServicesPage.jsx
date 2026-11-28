import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LocateFixed, MapPin, Navigation, X } from 'lucide-react';
import { DataState, EmptyState, LoadingBlock, MockDataNotice, PageHeader, SearchInput, Toggle } from '../components/ui';
import { ServiceMap } from '../components/map/ServiceMap';
import { ProviderList } from '../components/map/ProviderList';
import { ProviderDetails } from '../components/map/ProviderDetails';
import { CategoryFilter } from '../components/map/CategoryFilter';
import { LocationControl } from '../components/map/LocationControl';
import { RequestAccessModal } from '../components/requests/RequestAccessModal';
import { SERVICE_CATEGORIES } from '../components/map/serviceCategories';
import { locationService } from '../api/locationService';
import { useAsync } from '../hooks/useAsync';
import { useGeolocation } from '../hooks/useGeolocation';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { can } from '../auth/permissions';
import { env } from '../config/env';
import { DEFAULT_LOCATION, PRESET_LOCATIONS } from '../utils/constants';
import { distanceKm } from '../utils/geo';
import { tv } from '../utils/format';
import './NearbyServicesPage.css';

const ALL_KEYS = SERVICE_CATEGORIES.map((c) => c.key);
const RADIUS_OPTIONS = [5, 10, 15, 25, 50];

const searchableText = (p) =>
  [p.name, p.address, p.description, p.tubeWell?.ownerName, ...(p.details?.products ?? []), ...(p.details?.equipment?.map((e) => e.name) ?? []), ...(p.details?.crops ?? [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

/** Where the map starts: the farmer's registered farm, else their district, else Faisalabad. */
function initialCenter(user) {
  if (user?.farmLocation) return { lat: user.farmLocation.lat, lng: user.farmLocation.lng, label: user.farmLocation.label, source: 'farm' };
  const district = PRESET_LOCATIONS.find((p) => p.name === user?.district) ?? DEFAULT_LOCATION;
  return { ...district, label: district.name, source: 'default' };
}

export default function NearbyServicesPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const { user, preferences } = useAuth();
  const [searchParams] = useSearchParams();
  const geo = useGeolocation();

  // ---------- Location ----------
  const [center, setCenter] = useState(() => initialCenter(user));
  const [pickMode, setPickMode] = useState(false);
  const [map, setMap] = useState(null);

  useEffect(() => {
    if (geo.status === 'granted' && geo.position) {
      setCenter({ lat: geo.position.lat, lng: geo.position.lng, label: '', source: 'gps' });
      toast.success(t('nearby.showingAroundYou'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo.status, geo.position]);

  const choosePreset = (name) => {
    const preset = PRESET_LOCATIONS.find((p) => p.name === name);
    if (preset) {
      setCenter({ ...preset, label: preset.name, source: 'manual' });
      setPickMode(false);
    }
  };

  const handlePick = useCallback((point) => {
    setCenter({ ...point, label: '', source: 'pick' });
    setPickMode(false);
  }, []);

  // ---------- Filters ----------
  const initialCategory = searchParams.get('category');
  const [categories, setCategories] = useState(ALL_KEYS.includes(initialCategory) ? [initialCategory] : ALL_KEYS);
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [radiusKm, setRadiusKm] = useState(preferences?.defaultMapRadiusKm ?? 15);
  const debouncedQuery = useDebouncedValue(query, 200);

  const toggleCategory = (key) => setCategories((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));

  // ---------- Data (tube wells refresh live when owners/admins change them) ----------
  const { data: providers, loading, error, reload } = useAsync(() => locationService.getProviders({ lat: center.lat, lng: center.lng, radiusKm: 50 }), [center.lat, center.lng], {
    refreshOn: ['tube-wells'],
  });

  const inRadius = useMemo(
    () =>
      (providers ?? [])
        .map((p) => ({ ...p, distance: distanceKm(center, p) }))
        .filter((p) => p.distance <= radiusKm)
        .sort((a, b) => a.distance - b.distance),
    [providers, center, radiusKm],
  );

  const matchesSearch = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return (p) => !q || searchableText(p).includes(q);
  }, [debouncedQuery]);

  const visible = useMemo(
    () => inRadius.filter((p) => categories.includes(p.category) && (!availableOnly || p.availability === 'Available') && matchesSearch(p)),
    [inRadius, categories, availableOnly, matchesSearch],
  );

  const counts = useMemo(() => {
    const result = {};
    inRadius.filter((p) => (!availableOnly || p.availability === 'Available') && matchesSearch(p)).forEach((p) => (result[p.category] = (result[p.category] || 0) + 1));
    return result;
  }, [inRadius, availableOnly, matchesSearch]);

  const locationSuggestion = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 3) return null;
    return PRESET_LOCATIONS.find((p) => (p.name.toLowerCase().startsWith(q) || tv(p.name).startsWith(query.trim())) && p.name !== center.label) ?? null;
  }, [query, center.label]);

  // ---------- Selection & request ----------
  const [selectedId, setSelectedId] = useState(null);
  const [requestWell, setRequestWell] = useState(null);
  const selected = visible.find((p) => p.id === selectedId) ?? null;

  const recenter = () => map?.flyTo([center.lat, center.lng], 13, { duration: 0.6 });

  const handleCreated = (request) => {
    setRequestWell(null);
    navigate(`/requests?id=${request.id}`);
  };

  return (
    <div className="page nearby">
      <PageHeader title={t('nav.nearby')} description={t('nearby.description')} actions={<MockDataNotice>{t('nearby.sampleProviders')}</MockDataNotice>} />

      <div className="nearby__layout">
        <aside className="nearby__panel" aria-label={t('nearby.filtersLabel')}>
          <LocationControl
            center={center}
            geo={geo}
            onUseGps={geo.request}
            onPreset={choosePreset}
            onUseFarm={() => setCenter(initialCenter(user))}
            hasFarm={Boolean(user?.farmLocation)}
            pickMode={pickMode}
            onTogglePick={() => setPickMode((m) => !m)}
            sharesApproximate={preferences?.shareApproximateLocation}
          />

          <div className="nearby__section">
            <SearchInput value={query} onChange={setQuery} placeholder={t('nearby.searchPlaceholder')} label={t('nearby.searchLabel')} />
            {locationSuggestion && (
              <button type="button" className="suggestion" onClick={() => choosePreset(locationSuggestion.name)}>
                <Navigation size={14} aria-hidden="true" /> {t('nearby.moveTo', { place: tv(locationSuggestion.name) })}
              </button>
            )}
          </div>

          <div className="nearby__section">
            <CategoryFilter selected={categories} counts={counts} onToggle={toggleCategory} onSelectAll={() => setCategories(ALL_KEYS)} onClear={() => setCategories([])} />
          </div>

          <div className="nearby__section nearby__options">
            <Toggle label={t('nearby.availableOnly')} checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} />
            <label className="row-between text-sm">
              <span className="fw-600">{t('nearby.radius')}</span>
              <select className="input nearby__radius" value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))}>
                {RADIUS_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {t('weather.km', { value: r })}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="nearby__results">
            <div className="row-between nearby__results-head">
              <p className="panel-title">{loading ? t('nearby.searching') : t('nearby.resultsCount', { count: visible.length, radius: radiusKm })}</p>
            </div>
            <DataState
              loading={loading}
              error={error}
              onRetry={reload}
              isEmpty={!visible.length}
              skeleton={<LoadingBlock rows={5} height={44} />}
              empty={<EmptyState icon={MapPin} title={t('nearby.noResults')} message={t('nearby.noResultsText')} />}
            >
              <ProviderList providers={visible} selectedId={selectedId} onSelect={setSelectedId} />
            </DataState>
          </div>
        </aside>

        <div className={`nearby__map ${selected ? 'has-details' : ''}`}>
          <ServiceMap center={center} providers={visible} selectedId={selectedId} onSelect={setSelectedId} radiusKm={radiusKm} pickMode={pickMode} onPick={handlePick} onMapReady={setMap} />

          <button type="button" className="map-fab" onClick={recenter} aria-label={t('nearby.backToLocation')} title={t('nearby.backToLocation')}>
            <LocateFixed size={18} />
          </button>

          {pickMode && (
            <div className="map-banner" role="status">
              {t('nearby.pickBanner')}
              <button type="button" className="icon-btn" onClick={() => setPickMode(false)} aria-label={t('common.cancel')}>
                <X size={16} />
              </button>
            </div>
          )}

          {env.useMock && <div className="map-mock-label">{t('nearby.mockLabel')}</div>}

          {selected && (
            <div className="nearby__details">
              <ProviderDetails
                provider={selected}
                isMock={selected.isMock}
                onClose={() => setSelectedId(null)}
                onRequest={(p) => setRequestWell(p.tubeWell)}
                canRequest={can(user, 'requests.create')}
              />
            </div>
          )}
        </div>
      </div>

      <p className="text-xs muted">
        {t('nearby.footer')} <Link to="/requests">{t('nav.myRequests')}</Link>
      </p>

      <RequestAccessModal tubeWell={requestWell} onClose={() => setRequestWell(null)} onCreated={handleCreated} />
    </div>
  );
}
