import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, EmptyState, FilterChips, SearchInput, SelectInput } from '../ui';
import { REQUEST_STATUSES } from '../../utils/constants';
import { formatDate, formatRelativeTime, formatTime, tv } from '../../utils/format';

/**
 * Searchable, filterable table of requests (owner history, admin service requests).
 * @param columns  which optional columns to show: 'farmer', 'owner', 'tubeWell'
 */
export function RequestsTable({ requests, onSelect, columns = ['farmer', 'tubeWell'], tubeWells = [] }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [well, setWell] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...requests]
      .filter((r) => !status || r.status === status)
      .filter((r) => !well || r.tubeWellId === well)
      .filter((r) => !q || `${r.id} ${r.farmerName} ${r.ownerName} ${r.tubeWellName} ${r.tubeWellId}`.toLowerCase().includes(q))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [requests, search, status, well]);

  const count = (s) => requests.filter((r) => !s || r.status === s).length;

  return (
    <>
      <div className="toolbar">
        <SearchInput className="toolbar__search" value={search} onChange={setSearch} placeholder={t('requests.searchPlaceholder')} label={t('requests.searchLabel')} />
        {tubeWells.length > 0 && (
          <SelectInput aria-label={t('requests.filterWell')} value={well} onChange={(e) => setWell(e.target.value)} options={tubeWells.map((w) => ({ value: w.id, label: `${w.id} · ${w.name}` }))} placeholder={t('requests.allWells')} />
        )}
      </div>
      <div style={{ marginBottom: 'var(--space-4)' }}>
        <FilterChips
          label={t('requests.filterStatus')}
          value={status}
          onChange={setStatus}
          options={[{ value: '', label: t('common.all'), count: count('') }, ...REQUEST_STATUSES.map((s) => ({ value: s, label: tv(s), count: count(s) }))]}
        />
      </div>
      {filtered.length === 0 ? (
        <EmptyState title={t('requests.noneFound')} message={t('common.noMatchText')} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('requests.id')}</th>
                {columns.includes('farmer') && <th>{t('requests.farmer')}</th>}
                {columns.includes('tubeWell') && <th>{t('requests.tubeWell')}</th>}
                {columns.includes('owner') && <th>{t('tubeWell.owner')}</th>}
                <th>{t('requests.dateTime')}</th>
                <th>{t('requests.submitted')}</th>
                <th>{t('common.status')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="is-clickable" onClick={() => onSelect(r)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onSelect(r)}>
                  <td className="fw-600 ltr">{r.id}</td>
                  {columns.includes('farmer') && <td>{r.farmerName}</td>}
                  {columns.includes('tubeWell') && (
                    <td>
                      {r.tubeWellName}
                      <br />
                      <span className="text-xs muted ltr">{r.tubeWellId}</span>
                    </td>
                  )}
                  {columns.includes('owner') && <td>{r.ownerName ?? '—'}</td>}
                  <td>
                    {formatDate(r.requestedDate)}
                    <br />
                    <span className="text-xs muted">{formatTime(r.requestedTime)}</span>
                  </td>
                  <td className="muted">{formatRelativeTime(r.createdAt)}</td>
                  <td>
                    <Badge value={r.status} />
                    {r.history.some((h) => h.by.role === 'admin') && (
                      <span className="text-xs muted" style={{ display: 'block' }}>
                        {t('requests.adminInvolved')}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
