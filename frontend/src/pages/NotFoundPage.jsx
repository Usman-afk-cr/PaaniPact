import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Card, EmptyState } from '../components/ui';
import { ROLE_HOME, useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { role } = useAuth();
  return (
    <div className="page">
      <Card>
        <EmptyState
          icon={Compass}
          title="Page not found"
          message="The page you were looking for doesn't exist or you don't have access to it."
          action={
            <Link to={ROLE_HOME[role] ?? '/'} className="btn btn--primary btn--md">
              Back to dashboard
            </Link>
          }
        />
      </Card>
    </div>
  );
}
