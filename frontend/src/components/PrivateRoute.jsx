import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRoleDashboardRoute } from '../utils/constants';
import Layout from './Layout';

const PrivateRoute = ({ role }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Check if user has required role (SUPER_ADMIN can access ADMIN/MANAGER/DEPARTMENT_HEAD routes; ADMIN can access MANAGER/DEPARTMENT_HEAD)
  const isAllowed = () => {
    if (!role || user.role === role) return true;
    if (user.role === 'SUPER_ADMIN') return true;
    if (user.role === 'ADMIN' && role !== 'SUPER_ADMIN') return true;
    return false;
  };

  if (!isAllowed()) {
    return <Navigate to={getRoleDashboardRoute(user.role)} replace />;
  }

  return (
    <Layout>
      <Outlet />
    </Layout>
  );
};

export default PrivateRoute;
