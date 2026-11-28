import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, EmptyState, FilterChips, SearchInput, SelectInput } from '../ui';
import { formatDate, initials, tv } from '../../utils/format';

/** Searchable, filterable table of farmers or owners for the admin. */
export function UsersTable({ users, role, onSelect }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [tehsil, setTehsil] = useState('');
  const isFarmer = role === 'farmer';

  const tehsils = useMemo(() => [...new Set(users.map((u) => u.tehsil).filter(Boolean))].sort(), [users]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => !status || u.status === status)
      .filter((u) => !tehsil || u.tehsil === tehsil)
      .filter((u) => !q || `${u.name} ${u.phone} ${u.village} ${u.tehsil} ${u.email}`.toLowerCase().includes(q))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [users, search, status, tehsil]);

  const count = (s) => users.filter((u) => !s || u.status === s).length;

  return (
    <>
      <div className="toolbar">
        <SearchInput className="toolbar__search" value={search} onChange={setSearch} placeholder={t('admin.searchUsers')} label={t('admin.searchUsers')} />
        <SelectInput aria-label={t('fields.tehsil')} value={tehsil} onChange={(e) => setTehsil(e.target.value)} options={tehsils} placeholder={t('admin.allTehsils')} />
      </div>
      <div style={{ marginBottom: 'var(--space-4)' }}>
        <FilterChips
          label={t('common.status')}
          value={status}
          onChange={setStatus}
          options={[
            { value: '', label: t('common.all'), count: count('') },
            { value: 'active', label: tv('active'), count: count('active') },
            { value: 'inactive', label: tv('inactive'), count: count('inactive') },
          ]}
        />
      </div>
      {filtered.length === 0 ? (
        <EmptyState title={t('admin.noUsers')} message={t('common.noMatchText')} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('fields.fullName')}</th>
                <th>{t('fields.mobile')}</th>
                <th>{t('admin.location')}</th>
                {isFarmer ? <th className="num">{t('fields.farmSize')}</th> : <th className="num">{t('nav.myTubeWells')}</th>}
                <th className="num">{t('admin.requestCount')}</th>
                <th>{t('admin.joined')}</th>
                <th>{t('common.status')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id} className="is-clickable" onClick={() => onSelect(u)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onSelect(u)}>
                  <td>
                    <span className="user-cell">
                      <span className={`avatar avatar--${u.role}`} aria-hidden="true">
                        {initials(u.name)}
                      </span>
                      <span className="fw-600">{u.name}</span>
                    </span>
                  </td>
                  <td className="ltr">{u.phone}</td>
                  <td>
                    {u.village}
                    <br />
                    <span className="text-xs muted">{u.tehsil}</span>
                  </td>
                  <td className="num">{isFarmer ? t('format.acres', { value: u.farmSizeAcres ?? '—' }) : u.tubeWellCount}</td>
                  <td className="num">{u.requestCount}</td>
                  <td className="muted">{formatDate(u.createdAt)}</td>
                  <td>
                    <Badge value={u.status} dot>
                      {tv(u.status)}
                    </Badge>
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
