import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, ZoomControl } from 'react-leaflet';
import { Droplets, Users, Wrench, X } from 'lucide-react';
import { Badge, Card, DataState, LoadingBlock, PageHeader, Toggle } from '../../components/ui';
import { MarkerClusterLayer } from '../../components/map/MarkerClusterLayer';
import { ResizeWatcher } from '../../components/map/ServiceMap';
import { tubeWellToProvider } from '../../api/locationService';
import { tubeWellService } from '../../api/tubeWellService';
import { farmerService } from '../../api/farmerService';
import { requestService } from '../../api/requestService';
import { useAsync } from '../../hooks/useAsync';
import { DEFAULT_LOCATION } from '../../utils/constants';
import { formatTime, tv } from '../../utils/format';
import 'leaflet/dist/leaflet.css';
import '../../components/map/map.css';
import '../NearbyServicesPage.css';

/** Admin: all registered tube wells (incl. inactive) and farmers' farms on one map. */
export default function AdminMapPage() {
  const { t } = useTranslation();
  const wells = useAsync(() => tubeWellService.listAll(), [], { refreshOn: ['tube-wells'] });
  const farmers = useAsync(() => farmerService.list(), [], { refreshOn: ['users'] });
  const requests = useAsync(() => requestService.listAll(), [], { refreshOn: ['requests'] });
  const [showFarms, setShowFarms] = useState(true);
  const [showInactive, setShowInactive] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  const points = useMemo(() => {
    const wellPoints = (wells.data ?? [])
      .filter((w) => showInactive || w.isActive)
      .map((w) => ({ ...tubeWellToProvider(w), availability: w.isActive ? w.availability : 'Unavailable' }));
    const farmPoints = showFarms
      ? (farmers.data ?? [])
          .filter((f) => f.farmLocation)
          .map((f) => ({ id: f.id, name: f.name, category: 'farmer', lat: f.farmLocation.lat, lng: f.farmLocation.lng, availability: f.status === 'active' ? 'Available' : 'Unavailable', farmer: f }))
      : [];
    return [...wellPoints, ...farmPoints];
  }, [wells.data, farmers.data, showFarms, showInactive]);

  const selected = points.find((p) => p.id === selectedId) ?? null;
  const requestCount = (pred) => (requests.data ?? []).filter(pred).length;

  return (
    <div className="page">
      <PageHeader title={t('nav.mapOverview')} description={t('admin.mapDescription')} />
      <div className="row wrap" style={{ gap: 'var(--space-5)' }}>
        <Toggle label={t('admin.showFarms')} checked={showFarms} onChange={(e) => setShowFarms(e.target.checked)} />
        <Toggle label={t('admin.showInactive')} checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
        <span className="row text-sm muted" style={{ gap: 6 }}>
          <span className="legend-dot" style={{ background: 'var(--cat-tubewell)' }} /> {t('map.categories.tubewell')}
          <span className="legend-dot" style={{ background: 'var(--cat-farmer)' }} /> {t('admin.farms')}
        </span>
      </div>

      <DataState loading={wells.loading || farmers.loading} error={wells.error || farmers.error} onRetry={wells.reload} skeleton={<LoadingBlock rows={6} height={40} />}>
        <div className="nearby__map admin-map">
          <MapContainer center={[DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng]} zoom={12} zoomControl={false} className="service-map">
            <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <ZoomControl position="bottomright" />
            <ResizeWatcher />
            <MarkerClusterLayer providers={points} selectedId={selectedId} onSelect={setSelectedId} />
          </MapContainer>

          {selected && (
            <div className="nearby__details">
              <Card
                className="admin-map__panel"
                title={selected.name}
                subtitle={selected.category === 'farmer' ? t('roles.farmer') : <span className="ltr">{selected.id}</span>}
                icon={selected.category === 'farmer' ? Users : Droplets}
                action={
                  <button type="button" className="icon-btn" onClick={() => setSelectedId(null)} aria-label={t('common.close')}>
                    <X size={18} />
                  </button>
                }
              >
                {selected.tubeWell ? (
                  <div className="stack">
                    <div className="row wrap" style={{ gap: 6 }}>
                      <Badge value={selected.tubeWell.availability} />
                      <Badge value={selected.tubeWell.isActive ? 'active' : 'inactive'}>{selected.tubeWell.isActive ? t('admin.activeFilter') : t('admin.inactiveFilter')}</Badge>
                      {selected.tubeWell.ownershipStatus !== 'verified' && <Badge value="pending_verification">{t('tubeWell.ownershipPending')}</Badge>}
                    </div>
                    <dl className="kv kv--single">
                      <div className="kv__item">
                        <dt>{t('tubeWell.owner')}</dt>
                        <dd>
                          {selected.tubeWell.ownerName} <span className="ltr text-xs muted">{selected.tubeWell.ownerPhone}</span>
                        </dd>
                      </div>
                      <div className="kv__item">
                        <dt>{t('map.hours')}</dt>
                        <dd>
                          {formatTime(selected.tubeWell.operatingHours.open)} – {formatTime(selected.tubeWell.operatingHours.close)}
                        </dd>
                      </div>
                      <div className="kv__item">
                        <dt>{t('tubeWell.operationalStatus')}</dt>
                        <dd>{tv(selected.tubeWell.operationalStatus)}</dd>
                      </div>
                      <div className="kv__item">
                        <dt>{t('admin.requestCount')}</dt>
                        <dd>{requestCount((r) => r.tubeWellId === selected.id)}</dd>
                      </div>
                    </dl>
                    <Link to={`/admin/tube-well-management?manage=${selected.id}`} className="btn btn--primary btn--sm">
                      <Wrench size={14} aria-hidden="true" /> {t('admin.manage')}
                    </Link>
                  </div>
                ) : (
                  <div className="stack">
                    <dl className="kv kv--single">
                      <div className="kv__item">
                        <dt>{t('fields.village')}</dt>
                        <dd>{selected.farmer.village}</dd>
                      </div>
                      <div className="kv__item">
                        <dt>{t('fields.farmSize')}</dt>
                        <dd>{t('format.acres', { value: selected.farmer.farmSizeAcres })}</dd>
                      </div>
                      <div className="kv__item">
                        <dt>{t('admin.requestCount')}</dt>
                        <dd>{requestCount((r) => r.farmerId === selected.id)}</dd>
                      </div>
                    </dl>
                    <Link to="/admin/farmers" className="btn btn--secondary btn--sm">
                      <Users size={14} aria-hidden="true" /> {t('nav.farmers')}
                    </Link>
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      </DataState>
      <p className="text-xs muted">{t('admin.mapPrivacyNote')}</p>
    </div>
  );
}
