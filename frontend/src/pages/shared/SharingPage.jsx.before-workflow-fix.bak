import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, MapPin, Users } from 'lucide-react';
import { Card, DataState, EmptyState, MockDataNotice, PageHeader } from '../../components/ui';
import { SessionCard } from '../../components/domain/SessionCard';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { sharingService } from '../../services/sharingService';

const FARMER_TABS = [
  { id: 'open', label: 'Open to join', filter: (s) => s.status === 'Open' && !s.isParticipant },
  { id: 'mine', label: 'My sessions', filter: (s) => s.isParticipant || s.isCreator },
];
const OWNER_TABS = [
  { id: 'approval', label: 'Awaiting approval', filter: (s) => s.status === 'Pending approval' },
  { id: 'active', label: 'Active', filter: (s) => ['Open', 'Allocated'].includes(s.status) },
  { id: 'past', label: 'Completed & closed', filter: (s) => ['Completed', 'Declined', 'Cancelled'].includes(s.status) },
];

/** Water-sharing sessions: farmers join/create, owners approve and manage. */
export default function SharingPage() {
  const { role } = useAuth();
  const tabs = role === 'owner' ? OWNER_TABS : FARMER_TABS;
  const [tab, setTab] = useState(tabs[0].id);
  const { data: sessions, loading, error, reload } = useAsync(() => sharingService.listSessions(), [], { refreshOn: ['sessions'] });
  const current = tabs.find((t) => t.id === tab);
  const shown = sessions?.filter(current.filter) ?? [];

  return (
    <div className="page">
      <PageHeader
        title="Water Sharing"
        description={role === 'owner' ? 'Approve sharing sessions at your tubewells, run FairTurn and record usage.' : 'Share one tubewell window with neighbouring farmers. FairTurn orders the turns; FairCost splits the bill.'}
        actions={
          <>
            <MockDataNotice />
            {role === 'farmer' && (
              <Link to="/farmer/find" className="btn btn--primary btn--md">
                <MapPin size={16} aria-hidden="true" /> Start a session
              </Link>
            )}
          </>
        }
      />

      {role === 'farmer' && (
        <div className="info-note">
          <Info size={16} aria-hidden="true" />
          <span>To start a session, open a tubewell, switch to “Start sharing” and select free back-to-back slots. The owner approves it, then others can join.</span>
        </div>
      )}

      <div className="tabs-bar" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === tab} onClick={() => setTab(t.id)}>
            {t.label} ({sessions?.filter(t.filter).length ?? 0})
          </button>
        ))}
      </div>

      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={shown.length === 0}
        empty={
          <Card>
            <EmptyState icon={Users} title="No sessions here" message={role === 'owner' ? 'Sessions created by farmers at your tubewells will appear here.' : 'Check the other tab, or start your own session from a tubewell page.'} />
          </Card>
        }
      >
        {() => (
          <div className="card-grid">
            {shown.map((s) => (
              <SessionCard key={s.id} session={s} to={`/${role}/sharing/${s.id}`} />
            ))}
          </div>
        )}
      </DataState>
    </div>
  );
}
