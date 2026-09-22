// web/src/App.tsx
import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'; // No BrowserRouter!
import Header from './components/layout/Header';
import ProtectedRoute from './components/layout/ProtectedRoute';
import LoginPage from './pages/auth/LoginPage';
import ArticleList from './pages/articles/ArticleList';
import ArticleView from './pages/articles/ArticleView';
import ChangePasswordPage from './pages/settings/ChangePasswordPage';
import ProfilePage from './pages/settings/ProfilePage';
import GlobalAdminDashboard from './pages/admin/AdminDashboard';
import GroupAdminDashboard from './pages/admin/GroupAdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import GroupTreeManager from './pages/admin/GroupTreeManager';
import CreateArticle from './pages/articles/CreateArticle';
import { useAuthStore } from './stores/authStore';

function App() {
  const { checkAuth, isAuthenticated } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    async function initAuth() {
      await checkAuth();
      setLoading(false);
    }
    initAuth();
  }, [checkAuth]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated && location.pathname === '/login') {
    return (
      <div className="min-h-screen bg-gray-50">
        <LoginPage />
      </div>
    );
  }

  if (!isAuthenticated && location.pathname !== '/login') {
    return <Navigate to="/login" replace />;
  }

  if (isAuthenticated && location.pathname === '/login') {
    return <Navigate to="/articles" replace />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main>
        <Routes>
          <Route path="/articles" element={<ArticleList />} />
          <Route path="/articles/:id" element={<ArticleView />} />
          <Route
            path="/admin/global/*"
            element={
              <ProtectedRoute require="global_admin">
                <GlobalAdminDashboard />
              </ProtectedRoute>
            }
          >
            <Route index element={<GroupTreeManager />} />
            <Route path="users" element={<UserManagement />} />
          </Route>
          <Route
            path="/admin/group/*"
            element={
              <ProtectedRoute require={['admin', 'global_admin']}>
                <GroupAdminDashboard></GroupAdminDashboard>
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/articles" replace />} />
          <Route path="/settings/password" element={<ChangePasswordPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/settings/profile" element={<ProfilePage />} />
          <Route path="/articles/new" element={
              <ProtectedRoute require={['user', 'admin', 'global_admin']}>
                <CreateArticle />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;