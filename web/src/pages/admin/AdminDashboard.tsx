// web/src/pages/admin/AdminDashboard.tsx
import { Outlet } from 'react-router-dom';

export default function GlobalAdminDashboard() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Global Admin Dashboard</h1>
        <p className="text-gray-600 mt-1">Manage users, groups, and system-wide settings</p>
      </div>
      
      <Outlet />
    </div>
  );
}