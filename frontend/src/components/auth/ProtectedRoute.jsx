import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-agri-bg px-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-agri-secondary border-t-agri-primary" />
        <p className="mt-3 text-sm font-medium text-slate-600">
          Verifying your farmer session...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
