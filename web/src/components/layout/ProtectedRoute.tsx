// web/src/components/layout/ProtectedRoute.tsx
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';

interface Props {
  children: React.ReactNode;
  require?: string | string[];
}

export default function ProtectedRoute({ children, require }: Props) {
  const { isAuthenticated, user } = useAuthStore();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (require) {
    const roles = Array.isArray(require) ? require : [require];
    if (!roles.includes(user?.role || '')) {
      return <Navigate to="/articles" replace />;
    }
  }
  
  return <>{children}</>;
}