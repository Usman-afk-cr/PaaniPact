import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, Clock, Droplets, Gauge, MapPin, Phone, Ruler, Send, Star, Users, Zap } from 'lucide-react';
import { Badge, Button, Card, DataState, EmptyState, FormField, Modal, PageHeader, SegmentedControl, SelectInput, errorMessage } from '../../components/ui';
import { SlotPicker } from '../../components/domain/SlotPicker';
import { SessionCard } from '../../components/domain/SessionCard';
import { TubewellMap } from '../../components/map/TubewellMap';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { tubewellService } from '../../services/tubewellService';
import { availabilityService } from '../../services/availabilityService';
import { bookingService } from '../../services/bookingService';
import { sharingService } from '../../services/sharingService';
import { cropProfileService } from '../../services/cropProfileService';
import { formatDate, formatHours, formatPKR, formatTime, formatTimeRange, hoursBetween } from '../../utils/format';
import { formatDistance } from '../../utils/geo';

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="info-row">
      <Icon size={16} aria-hidden="true" />
      <div>
        <p className="info-row__label">{label}</p>
        <p className="info-row__value">{value}</p>
      </div>
    </div>
  );
}

/** Tubewell details, live slots, booking request and "start a sharing session". */
export default function TubewellDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [mode, setMode] = useState('book');
  const [selected, setSelected] = useState([]);
  const [form, setForm] = useState({ cropProfileId: '', areaAcres: '', message: '' });
  const [share, setShare] = useState(null); // share-session form when the modal is open
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useAsync(
    () =>
      Promise.all([tubewellService.getTubewell(id, user.farmLocation ? { lat: user.farmLocation.lat, lng: user.farmLocation.lng } : null), availabilityService.getSlots(id), cropProfileService.getMyCropProfiles(), sharingService.listSessions()]).then(
        ([tubewell, slots, crops, sessions]) => ({ tubewell, slots, crops, sessions: sessions.filter((s) => s.tubewellId === id && ['Open', 'Pending approval', 'Allocated'].includes(s.status)) }),
      ),
    [id, user.id],
    { refreshOn: ['tubewells', 'slots', 'bookings', 'sessions'] },
  );

  const chosen = useMemo(() => (data?.slots ?? []).filter((s) => selected.includes(s.id)).sort((a, b) => a.startTime.localeCompare(b.startTime)), [data, selected]);
  const hours = chosen.reduce((sum, s) => sum + hoursBetween(s.startTime, s.endTime), 0);

  const changeMode = (m) => {
    setMode(m);
    setSelected([]);
  };

  const sendBooking = async () => {
    setBusy(true);
    try {
      const booking = await bookingService.createBooking({ tubewellId: id, slotIds: selected, cropProfileId: form.cropProfileId || null, areaAcres: form.areaAcres || null, message: form.message });
      toast.success(`Booking #${booking.id} for ${booking.tubewellName} submitted successfully.`);
      setSelected([]);
      setForm({ cropProfileId: '', areaAcres: '', message: '' });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const createSession = async () => {
    if (!share.title.trim()) return toast.error('Give the session a title.');
    setBusy(true);
    try {
      const session = await sharingService.createSession({ tubewellId: id, slotIds: selected, ...share, cropProfileId: share.cropProfileId || null });
      toast.success(`Session ${session.id} created â€“ waiting for the owner's approval.`);
      setShare(null);
      navigate(`/farmer/sharing/${session.id}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <Link to="/farmer/find" className="see-all">
        <ArrowLeft size={14} aria-hidden="true" /> Back to Find Tubewells
      </Link>
      <DataState loading={loading} error={error} onRetry={reload}>
        {() => {
          const t = data.tubewell;
          const bookable = t.status === 'Available' && t.isListed;
          return (
            <>
              <PageHeader title={t.name} description={`${t.address} Â· Owner: ${t.ownerName}`} actions={<Badge value={t.status} dot />} />

              <div className="grid grid-main-side">
                <div className="stack">
                  <Card
                    title="Available time slots"
                    icon={Clock}
                    subtitle={bookable ? 'Select back-to-back slots, then send your request.' : 'This tubewell is not accepting bookings right now.'}
                    action={
                      bookable && (
                        <SegmentedControl
                          label="Action"
                          value={mode}
                          onChange={changeMode}
                          options={[
                            { value: 'book', label: 'Book for me', icon: CalendarPlus },
                            { value: 'share', label: 'Start sharing', icon: Users },
                          ]}
                        />
                      )
                    }
                  >
                    {bookable ? <SlotPicker slots={data.slots} selected={selected} onChange={setSelected} mode={mode} /> : <EmptyState title={t.status} message="Check back later or choose another tubewell." />}
                  </Card>

                  {bookable && chosen.length > 0 && mode === 'book' && (
                    <Card title="Booking request" icon={Send}>
                      <div className="booking-summary">
                        <p className="fw-600">
                          {formatDate(chosen[0].date)}, {formatTimeRange(chosen[0].startTime, chosen[chosen.length - 1].endTime)}
                        </p>
                        <p className="text-sm">
                          {formatHours(hours)} Ã— {formatPKR(t.pricePerHour)} = <strong>{formatPKR(hours * t.pricePerHour)}</strong> (estimate)
                        </p>
                        {chosen.some((s) => s.state === 'requested') && <p className="text-xs muted">Other farmers also requested this time. The owner will confirm one request.</p>}
                      </div>
                      <div className="form-grid" style={{ marginTop: 16 }}>
                        <FormField label="Crop profile" hint="Helps the owner understand your need">
                          {(p) => (
                            <SelectInput {...p} value={form.cropProfileId} onChange={(e) => setForm((f) => ({ ...f, cropProfileId: e.target.value }))} options={data.crops.map((c) => ({ value: c.id, label: c.name }))} placeholder="None" />
                          )}
                        </FormField>
                        <FormField label="Area to irrigate (acres)">
                          {(p) => <input {...p} className="input" type="number" min="0" step="0.5" value={form.areaAcres} onChange={(e) => setForm((f) => ({ ...f, areaAcres: e.target.value }))} />}
                        </FormField>
                        <FormField label="Message to owner" className="field--full">
                          {(p) => <textarea {...p} className="input" rows={2} maxLength={300} value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} placeholder="e.g. Field is next to the watercourse" />}
                        </FormField>
                      </div>
                      <div className="row" style={{ marginTop: 16 }}>
                        <Button icon={Send} loading={busy} onClick={sendBooking}>
                          Send booking request
                        </Button>
                        <Button variant="ghost" onClick={() => setSelected([])}>
                          Clear selection
                        </Button>
                      </div>
                    </Card>
                  )}

                  {bookable && chosen.length > 0 && mode === 'share' && (
                    <Card title="Start a water-sharing session" icon={Users}>
                      <div className="booking-summary">
                        <p className="fw-600">
                          {formatDate(chosen[0].date)}, {formatTimeRange(chosen[0].startTime, chosen[chosen.length - 1].endTime)} Â· {formatHours(hours)} total
                        </p>
                        <p className="text-sm">Other farmers can join after the owner approves. FairTurn will split the time; FairCost will split the bill.</p>
                      </div>
                      <div className="row" style={{ marginTop: 16 }}>
                        <Button icon={Users} onClick={() => setShare({ title: '', maxParticipants: 4, requestedHours: Math.min(2, hours), cropProfileId: '', notes: '' })}>
                          Continue
                        </Button>
                      </div>
                    </Card>
                  )}

                  {data.sessions.length > 0 && (
                    <Card title="Sharing sessions at this tubewell" icon={Users}>
                      <div className="card-grid">
                        {data.sessions.map((s) => (
                          <SessionCard key={s.id} session={s} to={`/farmer/sharing/${s.id}`} />
                        ))}
                      </div>
                    </Card>
                  )}
                </div>

                <div className="stack">
                  <Card title="Details" icon={Droplets}>
                    <div className="stack">
                      <p className="tubewell-card__price">
                        {formatPKR(t.pricePerHour)}
                        <small>/hour</small>
                      </p>
                      <div className="info-grid">
                        <InfoRow icon={Gauge} label="Flow rate" value={`${t.flowRateCusec} cusec`} />
                        <InfoRow icon={Zap} label="Power" value={t.powerSource} />
                        <InfoRow icon={Ruler} label="Depth" value={t.depthFt ? `${t.depthFt} ft` : 'â€”'} />
                        <InfoRow icon={Droplets} label="Water level" value={t.waterLevel} />
                        <InfoRow icon={Clock} label="Hours" value={`${formatTime(t.operatingHours?.open)} â€“ ${formatTime(t.operatingHours?.close)}`} />
                        <InfoRow icon={MapPin} label="Distance" value={t.distanceKm != null ? formatDistance(t.distanceKm) : 'â€”'} />
                        <InfoRow icon={Phone} label="Owner phone" value={t.ownerPhone} />
                        <InfoRow icon={Star} label="Rating" value={t.rating ?? 'New'} />
                      </div>
                      {t.notes && <p className="text-sm muted">{t.notes}</p>}
                    </div>
                  </Card>
                  <Card title="Location" icon={MapPin}>
                    <TubewellMap center={user.farmLocation ? { ...user.farmLocation, source: 'farm' } : null} tubewells={[t]} selectedId={t.id} height={260} />
                  </Card>
                </div>
              </div>

              <Modal
                open={Boolean(share)}
                onClose={() => setShare(null)}
                title="New sharing session"
                description="The owner must approve it before others can join."
                footer={
                  <>
                    <Button variant="secondary" onClick={() => setShare(null)} disabled={busy}>
                      Cancel
                    </Button>
                    <Button icon={Users} loading={busy} onClick={createSession}>
                      Create session
                    </Button>
                  </>
                }
              >
                {share && (
                  <div className="form-grid">
                    <FormField label="Session title" required className="field--full">
                      {(p) => <input {...p} className="input" maxLength={60} value={share.title} onChange={(e) => setShare((s) => ({ ...s, title: e.target.value }))} placeholder="e.g. Chak 208 morning share" />}
                    </FormField>
                    <FormField label="Max farmers">
                      {(p) => <SelectInput {...p} value={share.maxParticipants} onChange={(e) => setShare((s) => ({ ...s, maxParticipants: Number(e.target.value) }))} options={[2, 3, 4, 5, 6]} />}
                    </FormField>
                    <FormField label="Hours you need" hint={`Window: ${formatHours(hours)}`}>
                      {(p) => <input {...p} className="input" type="number" min="0.25" max={hours} step="0.25" value={share.requestedHours} onChange={(e) => setShare((s) => ({ ...s, requestedHours: e.target.value }))} />}
                    </FormField>
                    <FormField label="Crop profile" hint="Used by FairTurn for priority" className="field--full">
                      {(p) => <SelectInput {...p} value={share.cropProfileId} onChange={(e) => setShare((s) => ({ ...s, cropProfileId: e.target.value }))} options={data.crops.map((c) => ({ value: c.id, label: `${c.name} (${c.growthStage})` }))} placeholder="None" />}
                    </FormField>
                    <FormField label="Notes" className="field--full">
                      {(p) => <textarea {...p} className="input" rows={2} maxLength={200} value={share.notes} onChange={(e) => setShare((s) => ({ ...s, notes: e.target.value }))} />}
                    </FormField>
                  </div>
                )}
              </Modal>
            </>
          );
        }}
      </DataState>
    </div>
  );
}

