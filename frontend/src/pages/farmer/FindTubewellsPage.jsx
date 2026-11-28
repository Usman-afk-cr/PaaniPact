import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LayoutList, LocateFixed, Map as MapIcon, Table2 } from 'lucide-react';
import { Button, Card, DataState, EmptyState, MockDataNotice, PageHeader, SearchInput, SegmentedControl, SelectInput, Badge } from '../../components/ui';
import { TubewellMap } from '../../components/map/TubewellMap';
import { TubewellCard } from '../../components/domain/TubewellCard';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useGeolocation } from '../../hooks/useGeolocation';
import { tubewellService } from '../../services/tubewellService';
import { POWER_SOURCES, TUBEWELL_STATUSES, DEFAULT_LOCATION } from '../../utils/constants';
import { formatPKR } from '../../utils/format';
import { formatDistance } from '../../utils/geo';

const RADII = [5, 10, 15, 25, 50];
const SORTS = [
  { value: 'distance', label: 'Nearest first' },
  { value: 'price', label: 'Lowest price' },
  { value: 'rating', label: 'Best rated' },
  { value: 'flow', label: 'Highest flow' },
];

/** Map + list of registered tubewells with filters and a price comparison table. */
export default function FindTubewellsPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const geo = useGeolocation();
  const farm = user.farmLocation ? { ...user.farmLocation, label: user.farmLocation.label || 'Your farm', source: 'farm' } : { ...DEFAULT_LOCATION, label: 'Faisalabad', source: 'preset' };
  const [center, setCenter] = useState(farm);
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [radiusKm, setRadiusKm] = useState(user.preferences?.defaultRadiusKm ?? 15);
  const [status, setStatus] = useState('');
  const [powerSource, setPowerSource] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('distance');
  const [view, setView] = useState('map');
  const [selectedId, setSelectedId] = useState(null);
  const debouncedSearch = useDebouncedValue(search);

  useEffect(() => {
    if (geo.status === 'granted' && geo.position) setCenter({ lat: geo.position.lat, lng: geo.position.lng, label: 'You are here', source: 'gps' });
  }, [geo.status, geo.position]);

  const { data: tubewells, loading, error, reload } = useAsync(
    () => tubewellService.getNearbyTubewells({ lat: center.lat, lng: center.lng, radiusKm, search: debouncedSearch, status, powerSource, maxPrice: maxPrice ? Number(maxPrice) : null, sort }),
    [center.lat, center.lng, radiusKm, debouncedSearch, status, powerSource, maxPrice, sort],
    { refreshOn: ['tubewells', 'slots', 'bookings'] },
  );

  const available = useMemo(() => tubewells?.filter((t) => t.status === 'Available') ?? [], [tubewells]);
  const cheapest = available.length ? Math.min(...available.map((t) => t.pricePerHour)) : null;

  return (
    <div className="page">
      <PageHeader
        title="Find Tubewells"
        description="Registered tubewells near your farm. Compare prices and open one to book a slot."
        actions={
          <>
            <MockDataNotice />
            <Button variant="secondary" icon={LocateFixed} onClick={geo.request} loading={geo.status === 'locating'}>
              Use my location
            </Button>
          </>
        }
      />
      {geo.error && <p className="form-hint-warning">{geo.error}</p>}

      <Card>
        <div className="toolbar">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, village or owner" className="toolbar__search" />
          <SelectInput aria-label="Radius" value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))} options={RADII.map((r) => ({ value: r, label: `Within ${r} km` }))} />
          <SelectInput aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} options={TUBEWELL_STATUSES} placeholder="Any status" />
          <SelectInput aria-label="Power source" value={powerSource} onChange={(e) => setPowerSource(e.target.value)} options={POWER_SOURCES} placeholder="Any power source" />
          <SelectInput aria-label="Maximum price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} options={[800, 1000, 1200, 1500].map((p) => ({ value: p, label: `Up to ${formatPKR(p)}/h` }))} placeholder="Any price" />
          <SelectInput aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} options={SORTS} />
          <SegmentedControl
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: 'map', label: 'Map', icon: MapIcon },
              { value: 'list', label: 'List', icon: LayoutList },
              { value: 'compare', label: 'Compare', icon: Table2 },
            ]}
          />
        </div>
        <p className="results-count" style={{ marginTop: 12 }}>
          {tubewells ? `${tubewells.length} tubewell${tubewells.length === 1 ? '' : 's'} found · distances from ${center.label}` : 'Searching…'}
        </p>
      </Card>

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={tubewells?.length === 0}
        empty={
          <Card>
            <EmptyState icon={MapIcon} title="No tubewells match these filters" message="Try a larger radius or clear some filters." />
          </Card>
        }
      >
        {() =>
          view === 'compare' ? (
            <Card title="Price comparison" subtitle="Sorted by your chosen order. Lowest available price is highlighted.">
              <div className="table-wrap">
                <table className="table compare-table">
                  <thead>
                    <tr>
                      <th>Tubewell</th>
                      <th>Status</th>
                      <th className="num">Price / hour</th>
                      <th className="num">2-hour turn</th>
                      <th className="num">Distance</th>
                      <th className="num">Flow</th>
                      <th>Power</th>
                      <th className="num">Free slots</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {tubewells.map((t) => (
                      <tr key={t.id}>
                        <td className="fw-600">{t.name}</td>
                        <td>
                          <Badge value={t.status} />
                        </td>
                        <td className="num">
                          {formatPKR(t.pricePerHour)} {t.status === 'Available' && t.pricePerHour === cheapest && <Badge variant="green">Lowest</Badge>}
                        </td>
                        <td className="num">{formatPKR(t.pricePerHour * 2)}</td>
                        <td className="num">{t.distanceKm != null ? formatDistance(t.distanceKm) : '—'}</td>
                        <td className="num">{t.flowRateCusec} cusec</td>
                        <td>{t.powerSource}</td>
                        <td className="num">{t.openSlotCount}</td>
                        <td>
                          <Link to={`/farmer/tubewells/${t.id}`} className="btn btn--secondary btn--sm">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <div className={view === 'map' ? 'find-layout' : ''}>
              {view === 'map' && (
                <Card bodyClassName="card__body--flush">
                  <TubewellMap center={center} radiusKm={radiusKm} tubewells={tubewells} selectedId={selectedId} onSelect={setSelectedId} height={600} />
                  <p className="text-xs muted" style={{ padding: '8px 4px 0' }}>
                    <span className="legend-dot" style={{ background: 'var(--color-primary)' }} /> Available &nbsp;
                    <span className="legend-dot" style={{ background: 'var(--color-yellow)' }} /> Under maintenance &nbsp;
                    <span className="legend-dot" style={{ background: 'var(--color-danger)' }} /> Unavailable
                  </p>
                </Card>
              )}
              <ul className={`tubewell-list ${view === 'map' ? 'find-layout__list' : 'card-grid'}`}>
                {tubewells.map((t) => (
                  <li key={t.id}>
                    <TubewellCard tubewell={t} to={`/farmer/tubewells/${t.id}`} selected={t.id === selectedId} onSelect={view === 'map' ? setSelectedId : undefined} cheapest={t.status === 'Available' && t.pricePerHour === cheapest} />
                  </li>
                ))}
              </ul>
            </div>
          )
        }
      </DataState>
    </div>
  );
}
