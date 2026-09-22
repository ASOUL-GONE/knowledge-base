// web/src/pages/admin/GroupAdminDashboard.tsx
import { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import type { User, Article } from '../../api/types';
import { useToast } from '../../contexts/ToastContext';
import { useAuthStore } from '../../stores/authStore';
import { useQuery } from '@tanstack/react-query';
import MembersTab from './dashboard-tabs/MembersTab';
import ArticlesTab from './dashboard-tabs/ArticlesTab';
import PermissionsTab from './dashboard-tabs/PermissionsTab';

type TabView = 'overview' | 'members' | 'articles' | 'permissions';

export default function GroupAdminDashboard() {
  const { user } = useAuthStore();
  const { success, error: showError } = useToast();
  const [userGroupId, setUserGroupId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<TabView>('overview');
  const [selectedArticleId, setSelectedArticleId] = useState<number | null>(null);

  // Fetch user's primary group on mount
  useEffect(() => {
    const fetchUserGroup = async () => {
      try {
        const res = await api.get(`/users/${user?.id}`);
        if (res.data.groups && res.data.groups.length > 0) {
          setUserGroupId(res.data.groups[0].id);
        }
      } catch (err) {
        console.error('Failed to fetch user group:', err);
      }
    };

    if (user?.id) fetchUserGroup();
  }, [user]);

  if (!userGroupId) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <p className="text-gray-500">No group found. Please contact support.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Group Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">
            Manage your group members and articles
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-gray-200 mb-8">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview' as TabView, label: 'Overview' },
              { id: 'members' as TabView, label: 'Members'},
              { id: 'articles' as TabView, label: 'Articles'},
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm
                  ${activeTab === tab.id
                    ? 'border-purple-500 text-purple-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Conditional Rendering Based on Active Tab */}
        {activeTab === 'overview' && (
          <OverviewTab groupId={userGroupId} onNavigate={setActiveTab}/>
        )}
        
        {activeTab === 'members' && (
          <MembersTab groupId={userGroupId} onSuccess={() => setActiveTab('members')} onError={showError} />
        )}
        
        {activeTab === 'articles' && (
          <ArticlesTab 
            groupId={userGroupId} 
            onSuccess={() => setActiveTab('articles')}
            onError={showError}
            onViewPermissions={(articleId: number) => {
              setActiveTab('permissions');
              setSelectedArticleId(articleId);
            }} 
          />
        )}
        
        {activeTab === 'permissions' && (
          <PermissionsTab 
            articleId={selectedArticleId || undefined} 
            onSuccess={() => setActiveTab('articles')}
            onError={showError}
          />
        )}
      </div>
    </div>
  );
}

// Quick Stats Overview Component
function OverviewTab({ groupId, onNavigate }: { groupId: number; onNavigate: (tab: TabView) => void }) {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['group-stats', groupId],
    queryFn: async () => {
      const [membersRes, articlesRes] = await Promise.all([
        api.get(`/groups/${groupId}/members`),
        api.get(`/articles/by-group/${groupId}`)
      ]);
      return {
        memberCount: membersRes.data.length,
        articleCount: articlesRes.data.length,
        draftCount: articlesRes.data.filter((a: any) => a.status === 'draft').length
      };
    },
    enabled: !!groupId
  });

  if (isLoading) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">Group Members</h3>
          <p className="text-3xl font-bold text-purple-600 mt-2">{stats?.memberCount || 0}</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">Total Articles</h3>
          <p className="text-3xl font-bold text-purple-600 mt-2">{stats?.articleCount || 0}</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500">Pending Drafts</h3>
          <p className="text-3xl font-bold text-yellow-600 mt-2">{stats?.draftCount || 0}</p>
        </div>
      </div>

      <div className="flex gap-4">
        <button
          onClick={() => onNavigate('members')}
          className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
        >
          Manage Members
        </button>
        <button
          onClick={() => onNavigate('articles')}
          className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-100"
        >
          View Articles
        </button>
      </div>
    </div>
  );
}