// web/src/pages/admin/AdminDashboard.tsx
import { Outlet, Link, useLocation } from 'react-router-dom';

export default function GlobalAdminDashboard() {
  const location = useLocation();
  const pathname = location.pathname;

  const isActiveGroups = pathname === '/admin/global/' || pathname === '/admin/global';
  const isActiveUsers = pathname.startsWith('/admin/global/users');

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Global Admin Dashboard</h1>
        <p className="text-gray-600 mt-1">Manage users, groups, and system-wide settings</p>
      </div>
      
      {/* Navigation Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <Link
            to="/admin/global/"
            className={`pb-4 px-1 border-b-2 font-medium text-sm ${
              isActiveGroups
                ? 'border-purple-500 text-purple-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Groups
          </Link>
          
          <Link
            to="/admin/global/users"
            className={`pb-4 px-1 border-b-2 font-medium text-sm ${
              isActiveUsers
                ? 'border-purple-500 text-purple-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Users
          </Link>
        </nav>
      </div>
      
      <Outlet />
    </div>
  );
}