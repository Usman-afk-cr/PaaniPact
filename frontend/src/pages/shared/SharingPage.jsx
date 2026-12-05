import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { Card, DataState, EmptyState, MockDataNotice, PageHeader } from '../../components/ui';
import { SessionCard } from '../../components/domain/SessionCard';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { sharingService } from '../../services/sharingService';

const FARMER_TABS = [
  { id: 'open', label: 'Open to join', filter: (s) => s.status === 'Open' && !s.isParticipant },
  { id: 'mine', label: 'Participation history', filter: (s) => s.isParticipant && s.status !== 'Completed' },
  { id: 'completed', label: 'Completed Sessions', filter: (s) => s.isParticipant && s.status === 'Completed' },
];

const OWNER_TABS = [
  { id: 'active', label: 'Active sessions', filter: (s) => ['Open', 'Allocated'].includes(s.status) },
  { id: 'past', label: 'Completed sessions', filter: (s) => ['Completed', 'Cancelled', 'Declined'].includes(s.status) },
];

export default function SharingPage() {
  const { role } = useAuth();
  const isOwner = String(role).toLowerCase() === 'owner';
  const tabs = isOwner ? OWNER_TABS : FARMER_TABS;
  const [tab, setTab] = useState(tabs[0].id);

  const { data: sessions, loading, error, reload } = useAsync(
    () => sharingService.listSessions(),
    [],
    { refreshOn: ['sessions'] },
  );

  const current = tabs.find((item) => item.id === tab) ?? tabs[0];
  const shown = sessions?.filter(current.filter) ?? [];

  return (
    <div className="page">
      <PageHeader
        title="Water Sharing"
        description={
          isOwner
            ? 'Create shared irrigation sessions from your available slots, manage participants, run FairTurn and finalize FairCost.'
            : 'Find open shared irrigation sessions, join a session and receive your FairTurn allocation.'
        }
        actions={
          <>
            <MockDataNotice />
            {isOwner && (
              <Link to="/owner/availability" className="btn btn--primary btn--md">
                Create Session
              </Link>
            )}
          </>
        }
      />

      <div className="tabs-bar" role="tablist">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === tab}
            onClick={() => setTab(item.id)}
          >
            {item.label} ({sessions?.filter(item.filter).length ?? 0})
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
            <EmptyState
              icon={Users}
              title={isOwner ? 'No sessions yet' : 'No sessions here'}
              message={
                isOwner
                  ? 'Create a shared session from an available slot on your Availability page. Your sessions will appear here.'
                  : tab === 'completed'
                    ? 'You do not have any completed shared sessions yet.'
                  : tab === 'open'
                    ? 'No open shared irrigation sessions are available right now. Check again later.'
                    : 'You have not joined any shared irrigation sessions yet.'
              }
            />
          </Card>
        }
      >
        {() => (
          <div className="card-grid">
            {shown.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                to={`/${isOwner ? 'owner' : 'farmer'}/sharing/${session.id}`}
              />
            ))}
          </div>
        )}
      </DataState>
    </div>
  );
}
