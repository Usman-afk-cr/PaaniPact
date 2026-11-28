import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarClock, Check, ClipboardList, Droplets, Gauge, MapPin, Pencil, Plus, Power, Trash, WavesHorizontal } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, DataState, EmptyState, FilterChips, IconButton, LoadingBlock, PageHeader, ProgressBar, Skeleton, StatCard, errorMessage } from '../components/ui';
import { MoistureZone, moistureStatus } from '../components/irrigation/MoistureZone';
import { ScheduleFormModal } from '../components/irrigation/ScheduleFormModal';
import { WaterUsageChart } from '../components/charts/WaterUsageChart';
import { irrigationService } from '../api/irrigationService';
import { requestService } from '../api/requestService';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { dayOfMonth, formatDuration, formatLiters, formatShortDate, formatTime, formatWeekday, todayIso, tv } from '../utils/format';
import { SCHEDULE_STATUSES } from '../utils/constants';
import './IrrigationPage.css';

export default function IrrigationPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const overview = useAsync(() => irrigationService.getOverview(), []);
  const schedules = useAsync(() => irrigationService.listSchedules(), []);
  const requests = useAsync(() => requestService.listMine(), [], { refreshOn: ['requests'] });

  const [statusFilter, setStatusFilter] = useState('');
  const [formState, setFormState] = useState({ open: false, schedule: null });
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const zones = overview.data?.zones ?? [];
  const usage = overview.data?.waterUsage ?? [];
  const weekTotal = usage.reduce((sum, d) => sum + d.liters, 0);
  const weeklyTarget = overview.data?.status.weeklyTargetLiters ?? 1;
  const dryZones = zones.filter((z) => moistureStatus(z).value === 'Too dry').length;

  const sortedSchedules = useMemo(
    () =>
      (schedules.data ?? [])
        .filter((s) => !statusFilter || s.status === statusFilter)
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    [schedules.data, statusFilter],
  );

  const nextSchedule = useMemo(
    () =>
      (schedules.data ?? [])
        .filter((s) => s.status === 'Scheduled' && s.date >= todayIso())
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))[0],
    [schedules.data],
  );

  const upcomingRequests = useMemo(
    () => (requests.data ?? []).filter((r) => ['Pending', 'Accepted', 'Alternative Proposed'].includes(r.status)).sort((a, b) => a.requestedDate.localeCompare(b.requestedDate)),
    [requests.data],
  );

  const countFor = (status) => (schedules.data ?? []).filter((s) => !status || s.status === status).length;

  const openNew = (prefill = null) => setFormState({ open: true, schedule: prefill });
  const closeForm = () => setFormState({ open: false, schedule: null });

  const saveSchedule = async (values) => {
    try {
      if (formState.schedule?.id) {
        const updated = await irrigationService.updateSchedule(formState.schedule.id, values);
        schedules.setData((list) => list.map((s) => (s.id === updated.id ? updated : s)));
        toast.success(t('irrigation.scheduleUpdated'));
      } else {
        const created = await irrigationService.createSchedule({ ...values, status: 'Scheduled' });
        schedules.setData((list) => [created, ...list]);
        toast.success(t('irrigation.scheduleCreated', { field: created.field }));
      }
      closeForm();
    } catch (err) {
      toast.error(errorMessage(err, t));
    }
  };

  const markCompleted = async (schedule) => {
    try {
      const updated = await irrigationService.updateSchedule(schedule.id, { status: 'Completed' });
      schedules.setData((list) => list.map((s) => (s.id === updated.id ? updated : s)));
      toast.success(t('irrigation.markedCompleted'));
    } catch (err) {
      toast.error(errorMessage(err, t));
    }
  };

  const deleteSchedule = async () => {
    setBusy(true);
    try {
      await irrigationService.deleteSchedule(deleting.id);
      schedules.setData((list) => list.filter((s) => s.id !== deleting.id));
      toast.success(t('irrigation.scheduleDeleted'));
      setDeleting(null);
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  const s = overview.data?.status;

  return (
    <div className="page">
      <PageHeader
        title={t('nav.irrigation')}
        description={t('irrigation.description')}
        actions={
          <Button icon={Plus} onClick={() => openNew()} disabled={!zones.length}>
            {t('irrigation.newSchedule')}
          </Button>
        }
      />

      <section className="grid grid-4">
        {overview.loading || !s ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} height={92} radius={14} />)
        ) : (
          <>
            <StatCard icon={Power} label={t('irrigation.systemStatus')} value={tv(s.systemStatus)} hint={`${s.activeField} · ${tv(s.waterSource)}`} tone="green" />
            <StatCard icon={Droplets} label={t('irrigation.usedToday')} value={formatLiters(s.todayUsageLiters)} hint={t('irrigation.allFields')} tone="blue" />
            <StatCard icon={Gauge} label={t('irrigation.thisWeek')} value={formatLiters(weekTotal)} tone="yellow">
              <div style={{ marginTop: 6 }}>
                <ProgressBar value={(weekTotal / weeklyTarget) * 100} tone={weekTotal > weeklyTarget ? 'red' : 'yellow'} size="sm" label={t('irrigation.budgetUsed')} />
                <p className="stat-card__hint">{t('irrigation.budgetText', { pct: Math.round((weekTotal / weeklyTarget) * 100), budget: formatLiters(weeklyTarget) })}</p>
              </div>
            </StatCard>
            <StatCard
              icon={CalendarClock}
              label={t('irrigation.nextIrrigation')}
              value={nextSchedule ? formatTime(nextSchedule.startTime) : '—'}
              hint={nextSchedule ? `${formatShortDate(nextSchedule.date)} · ${nextSchedule.field}` : t('irrigation.nothingScheduled')}
              tone="blue"
            />
          </>
        )}
      </section>
      {overview.error && (
        <Card>
          <DataState error={overview.error} onRetry={overview.reload} />
        </Card>
      )}

      <section className="grid grid-2">
        <Card title={t('irrigation.moistureByField')} subtitle={dryZones ? t('irrigation.fieldsNeedWater', { count: dryZones }) : t('irrigation.allInRange')} icon={Droplets}>
          <DataState loading={overview.loading} error={overview.error} isEmpty={!zones.length} skeleton={<LoadingBlock rows={5} height={30} />}>
            <ul className="zones">
              {zones.map((zone) => (
                <MoistureZone key={zone.id} zone={zone} onSchedule={(z) => openNew({ field: z.field, crop: z.crop, method: z.method })} />
              ))}
            </ul>
            <p className="zones__legend">
              <span className="zones__legend-band" /> {t('irrigation.targetRange')}
            </p>
          </DataState>
        </Card>

        <Card title={t('irrigation.waterUsage')} subtitle={t('irrigation.waterUsageHint')} icon={WavesHorizontal}>
          <DataState loading={overview.loading} error={overview.error} isEmpty={!usage.length} skeleton={<Skeleton height={260} />}>
            <WaterUsageChart data={usage} />
          </DataState>
        </Card>
      </section>

      <Card
        title={t('irrigation.schedule')}
        icon={CalendarClock}
        action={
          <Button size="sm" icon={Plus} onClick={() => openNew()} disabled={!zones.length}>
            {t('common.add')}
          </Button>
        }
      >
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <FilterChips
            label={t('irrigation.filterStatus')}
            value={statusFilter}
            onChange={setStatusFilter}
            options={[{ value: '', label: t('common.all'), count: countFor('') }, ...SCHEDULE_STATUSES.map((st) => ({ value: st, label: tv(st), count: countFor(st) }))]}
          />
        </div>
        <DataState
          loading={schedules.loading}
          error={schedules.error}
          onRetry={schedules.reload}
          isEmpty={!sortedSchedules.length}
          skeleton={<LoadingBlock rows={5} />}
          empty={<EmptyState icon={CalendarClock} title={t('irrigation.noSchedules')} message={t('irrigation.noSchedulesText')} />}
        >
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('irrigation.field')}</th>
                  <th>{t('irrigation.dateTime')}</th>
                  <th>{t('irrigation.duration')}</th>
                  <th>{t('irrigation.method')}</th>
                  <th>{t('irrigation.source')}</th>
                  <th>{t('common.status')}</th>
                  <th className="num">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {sortedSchedules.map((sch) => (
                  <tr key={sch.id}>
                    <td>
                      <span className="fw-600">{sch.field}</span>
                      <br />
                      <span className="text-xs muted">{tv(sch.crop)}</span>
                    </td>
                    <td>
                      {formatShortDate(sch.date)}
                      <br />
                      <span className="text-xs muted">{formatTime(sch.startTime)}</span>
                    </td>
                    <td>{formatDuration(sch.durationMinutes)}</td>
                    <td>{tv(sch.method)}</td>
                    <td>{tv(sch.waterSource)}</td>
                    <td>
                      <Badge value={sch.status} />
                    </td>
                    <td className="num">
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 2 }}>
                        {sch.status === 'Scheduled' && <IconButton icon={Check} label={t('irrigation.markCompleted')} onClick={() => markCompleted(sch)} />}
                        <IconButton icon={Pencil} label={t('irrigation.editSchedule')} onClick={() => setFormState({ open: true, schedule: sch })} />
                        <IconButton icon={Trash} label={t('irrigation.deleteSchedule')} className="icon-btn--danger" onClick={() => setDeleting(sch)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataState>
      </Card>

      <Card
        title={t('irrigation.tubeWellRequests')}
        subtitle={t('irrigation.tubeWellRequestsHint')}
        icon={ClipboardList}
        action={
          <div className="row">
            <Link to="/nearby?category=tubewell" className="btn btn--secondary btn--sm">
              <MapPin size={14} aria-hidden="true" /> {t('irrigation.findTubeWell')}
            </Link>
            <Link to="/requests" className="btn btn--ghost btn--sm">
              {t('common.seeAll')}
            </Link>
          </div>
        }
      >
        <DataState
          loading={requests.loading}
          error={requests.error}
          onRetry={requests.reload}
          isEmpty={!upcomingRequests.length}
          skeleton={<LoadingBlock rows={2} height={40} />}
          empty={<EmptyState icon={MapPin} title={t('irrigation.noRequests')} message={t('irrigation.noRequestsText')} />}
        >
          {() => (
            <ul className="bookings">
              {upcomingRequests.map((r) => (
                <li key={r.id}>
                  <Link to={`/requests?id=${r.id}`} className="booking plain-link">
                    <div className="booking__date">
                      <span className="booking__day">{formatWeekday(r.requestedDate)}</span>
                      <span className="booking__num">{dayOfMonth(r.requestedDate)}</span>
                    </div>
                    <div className="booking__info">
                      <p className="fw-600">{r.tubeWellName}</p>
                      <p className="text-sm muted">
                        <span className="ltr">{r.id}</span> · {formatTime(r.requestedTime)} · {t('format.hours', { count: r.durationHours })}
                      </p>
                    </div>
                    <Badge value={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </DataState>
      </Card>

      <ScheduleFormModal open={formState.open} schedule={formState.schedule} zones={zones} onClose={closeForm} onSubmit={saveSchedule} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={t('irrigation.deleteTitle')}
        message={deleting ? t('irrigation.deleteMessage', { field: deleting.field, date: formatShortDate(deleting.date) }) : ''}
        onConfirm={deleteSchedule}
        onCancel={() => setDeleting(null)}
        loading={busy}
      />
    </div>
  );
}
