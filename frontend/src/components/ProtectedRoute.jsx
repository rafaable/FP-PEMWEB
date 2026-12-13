import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from './StateViews';

export function ProtectedRoute({ allowedRole, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFCFE]">
        <LoadingSpinner label="Memeriksa sesi login..." />
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          notice: 'Kamu harus login terlebih dahulu^^',
        }}
      />
    );
  }

  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={user.role === 'KARYAWAN' ? '/admin' : '/app'} replace />;
  }

  return children;
}
