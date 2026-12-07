import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarClock, CalendarPlus, Lock, LockOpen, Plus, Trash } from 'lucide-react';
import { Badge, Button, Card, DataState, EmptyState, FormField, MockDataNotice, PageHeader, SelectInput, errorMessage } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { tubewellService } from '../../services/tubewellService';
import { availabilityService } from '../../services/availabilityService';
import { SLOT_LENGTHS } from '../../utils/constants';
import { formatShortDate, formatTimeRange, isoDateFromToday } from '../../utils/format';

const NEXT_DAYS = Array.from({ length: 14 }, (_, i) => isoDateFromToday(i));

/** Owner publishes, blocks and deletes time slots for one tubewell. */
export default function AvailabilityPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const wells = useAsync(() => tubewellService.getMyTubewells(), [], { refreshOn: ['tubewells'] });
  const tubewellId = params.get('tubewell') || wells.data?.[0]?.id || '';
  const tubewell = wells.data?.find((t) => String(t.id) === String(tubewellId));

  const slots = useAsync(() => (tubewellId ? availabilityService.getSlots(tubewellId) : Promise.resolve([])), [tubewellId], { refreshOn: ['slots', 'bookings', 'sessions'] });
  const [form, setForm] = useState({ dates: [], startTime: '', endTime: '', slotHours: 2 });
  const [busyId, setBusyId] = useState(null);
  const [adding, setAdding] = useState(false);

  const byDate = useMemo(() => {
    const groups = new Map();
    (slots.data ?? []).forEach((s) => {
      if (!groups.has(s.date)) groups.set(s.date, []);
      groups.get(s.date).push(s);
    });
    return [...groups.entries()];
  }, [slots.data]);

  const toggleDate = (date) => setForm((f) => ({ ...f, dates: f.dates.includes(date) ? f.dates.filter((d) => d !== date) : [...f.dates, date] }));

  const addSlots = async () => {
    setAdding(true);
    try {
      const { created, skipped } = await availabilityService.addSlots({
        tubewellId,
        dates: form.dates,
        startTime: form.startTime || (tubewell.operatingHours?.open ?? '06:00'),
        endTime: form.endTime || (tubewell.operatingHours?.close ?? '20:00'),
        slotHours: Number(form.slotHours),
      });
      toast.success(`${created} slot(s) published${skipped ? `, ${skipped} skipped (already exist)` : ''}.`);
      setForm((f) => ({ ...f, dates: [] }));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const act = async (slot, action) => {
    setBusyId(slot.id);
    try {
      if (action === 'delete') await availabilityService.deleteSlot(slot.id);
      else await availabilityService.setSlotStatus(slot.id, action);
      toast.success(action === 'delete' ? 'Slot deleted.' : action === 'blocked' ? 'Slot blocked â€“ farmers cannot request it.' : 'Slot reopened.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page">
      <PageHeader title="Availability" description="Publish the time slots farmers can request. Booked or shared slots are locked automatically." actions={<MockDataNotice />} />
      <DataState
        loading={wells.loading}
        error={wells.error}
        onRetry={wells.reload}
        isEmpty={wells.data?.length === 0}
        empty={<Card><EmptyState icon={CalendarClock} title="Register a tubewell first" action={<Link to="/owner/tubewells/new" className="btn btn--primary btn--md">Register tubewell</Link>} /></Card>}
      >
        {() => (
          <>
            <Card>
              <div className="toolbar">
                <SelectInput aria-label="Tubewell" value={tubewellId} onChange={(e) => setParams({ tubewell: e.target.value }, { replace: true })} options={wells.data.map((t) => ({ value: t.id, label: `${t.name} (${t.status})` }))} />
                {tubewell && (
                  <span className="text-sm muted">
                    Operating hours {formatTimeRange((tubewell.operatingHours?.open ?? '06:00'), (tubewell.operatingHours?.close ?? '20:00'))} Â· {tubewell.openSlotCount} free upcoming slot(s)
                  </span>
                )}
              </div>
              {tubewell && tubewell.status !== 'Available' && <p className="form-hint-warning" style={{ marginTop: 12 }}>This tubewell is â€œ{tubewell.status}â€, so farmers cannot book it until you set it to Available.</p>}
            </Card>

            <div className="grid grid-main-side">
              <Card title="Upcoming slots" icon={CalendarClock}>
                <DataState loading={slots.loading} error={slots.error} onRetry={slots.reload} isEmpty={!slots.data?.length} empty={<EmptyState title="No upcoming slots" message="Use â€œPublish slotsâ€ to open time for farmers." />}>
                  {() => (
                    <div className="stack">
                      {byDate.map(([date, list]) => (
                        <div key={date}>
                          <p className="details-subtitle">{formatShortDate(date)}</p>
                          <div className="table-wrap">
                            <table className="table">
                              <tbody>
                                {list.map((s) => (
                                  <tr key={s.id}>
                                    <td className="fw-600">{formatTimeRange(s.startTime, s.endTime)}</td>
                                    <td>
                                      <Badge value={s.state} />
                                    </td>
                                    <td className="text-sm muted">{s.state === 'booked' ? `Booked by ${s.bookedBy}` : s.state === 'requested' ? `${s.pendingCount} pending request(s)` : s.state === 'shared' ? `Sharing session ${s.sessionId}` : ''}</td>
                                    <td>
                                      <div className="row" style={{ justifyContent: 'flex-end' }}>
                                        {s.state === 'open' && (
                                          <Button variant="ghost" size="sm" icon={Lock} loading={busyId === s.id} onClick={() => act(s, 'blocked')}>
                                            Block
                                          </Button>
                                        )}
                                        {s.state === 'blocked' && (
                                          <Button variant="ghost" size="sm" icon={LockOpen} loading={busyId === s.id} onClick={() => act(s, 'open')}>
                                            Reopen
                                          </Button>
                                        )}
                                        {(s.state === 'open' || s.state === 'blocked') && (
                                          <Button variant="ghost" size="sm" icon={Trash} disabled={busyId === s.id} onClick={() => act(s, 'delete')} aria-label="Delete slot" />
                                        )}
                                        {s.state === 'requested' && (
                                          <Link to="/owner/bookings" className="btn btn--secondary btn--sm">
                                            Review
                                          </Link>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </DataState>
              </Card>

              <Card title="Publish slots" icon={CalendarPlus} subtitle="Pick dates and a time window â€“ it is split into equal slots.">
                {tubewell && (
                  <div className="stack">
                    <div>
                      <p className="field__label">Dates</p>
                      <div className="chips">
                        {NEXT_DAYS.map((d) => (
                          <button key={d} type="button" className={`chip ${form.dates.includes(d) ? 'chip--active' : ''}`} aria-pressed={form.dates.includes(d)} onClick={() => toggleDate(d)}>
                            {formatShortDate(d)}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="form-grid">
                      <FormField label="From">
                        {(p) => <input {...p} className="input" type="time" step="1800" value={form.startTime || (tubewell.operatingHours?.open ?? '06:00')} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} />}
                      </FormField>
                      <FormField label="To">
                        {(p) => <input {...p} className="input" type="time" step="1800" value={form.endTime || (tubewell.operatingHours?.close ?? '20:00')} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} />}
                      </FormField>
                      <FormField label="Slot length" className="field--full">
                        {(p) => <SelectInput {...p} value={form.slotHours} onChange={(e) => setForm((f) => ({ ...f, slotHours: e.target.value }))} options={SLOT_LENGTHS.map((h) => ({ value: h, label: `${h} hour${h > 1 ? 's' : ''}` }))} />}
                      </FormField>
                    </div>
                    <Button icon={Plus} onClick={addSlots} loading={adding} disabled={!form.dates.length}>
                      Publish {form.dates.length ? `for ${form.dates.length} day(s)` : 'slots'}
                    </Button>
                  </div>
                )}
              </Card>
            </div>
          </>
        )}
      </DataState>
    </div>
  );
}

