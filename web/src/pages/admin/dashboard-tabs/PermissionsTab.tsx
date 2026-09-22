// web/src/pages/admin/dashboard-tabs/PermissionsTab.tsx
import { useState, useEffect, useCallback } from 'react';
import api from '../../../api/client';
import { useToast } from '../../../contexts/ToastContext';

interface PermissionsTabProps {
  articleId?: number;
  onSuccess?: () => void;
  onError?: (msg: string) => void;
}

export default function PermissionsTab({ articleId, onSuccess, onError }: PermissionsTabProps) {
  const { success, error: showError } = useToast();
  const [permissions, setPermissions] = useState<any>({
    groupPermissions: [],
    userPermissions: []
  });
  const [showGrantForm, setShowGrantForm] = useState(false);
  const [selectedType, setSelectedType] = useState<'user' | 'group'>('group');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [permissionLevel, setPermissionLevel] = useState<'view' | 'edit' | 'admin'>('view');
  const [availableOptions, setAvailableOptions] = useState<any[]>([]);
  const [backToArticles, setBackToArticles] = useState(false);

  const fetchPermissions = useCallback(async () => {
    if (!articleId) return;
    try {
      const res = await api.get(`/articles/${articleId}/permissions`);
      setPermissions(res.data);
    } catch (err: any) {
      onError?.(`Failed to load permissions: ${err.response?.data?.message || err.message}`);
    }
  }, [articleId, onError]);

  const fetchAvailableOptions = async () => {
    try {
      const [groupsRes, usersRes] = await Promise.all([
        api.get('/groups/tree'),
        api.get('/users')
      ]);
      
      const groups = groupsRes.data.flatMap((g: any) => {
        const flatten = [g];
        if (g.children) flatten.push(...g.children);
        return flatten;
      });
      
      const users = usersRes.data;
      
      if (selectedType === 'group') {
        const existingGroupIds = permissions.groupPermissions.map((gp: any) => gp.groupId);
        setAvailableOptions(groups.filter((g: any) => !existingGroupIds.includes(g.id)));
      } else {
        const existingUserIds = permissions.userPermissions.map((up: any) => up.userId);
        setAvailableOptions(users.filter((u: any) => !existingUserIds.includes(u.id)));
      }
    } catch (err) {
      onError?.('Failed to load options');
    }
  };

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  useEffect(() => {
    if (showGrantForm && articleId) {
      fetchAvailableOptions();
    }
  }, [showGrantForm, selectedType, articleId]);

  const handleGrantPermission = async () => {
    if (!articleId || selectedId === null) return;
    
    try {
      if (selectedType === 'group') {
        await api.post(`/articles/${articleId}/permissions/groups`, {
          articleId,
          groupId: selectedId,
          permissionLevel
        });
      } else {
        await api.post(`/articles/${articleId}/permissions/users`, {
          articleId,
          userId: selectedId,
          permissionLevel
        });
      }
      
      success('Permission granted');
      setShowGrantForm(false);
      setSelectedId(null);
      fetchPermissions();
      onSuccess?.();
    } catch (err: any) {
      onError?.(`Failed to grant permission: ${err.response?.data?.message || err.message}`);
    }
  };

  const handleRemovePermission = async (type: 'group' | 'user', id: number) => {
    if (!articleId) return;
    try {
      await api.delete(`/articles/${articleId}/permissions/${type}s/${id}`);
      success('Permission removed');
      fetchPermissions();
      onSuccess?.();
    } catch (err: any) {
      onError?.(`Failed to remove permission: ${err.response?.data?.message || err.message}`);
    }
  };

  if (!articleId) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 mb-4">Select an article to manage permissions.</p>
        <button
          onClick={() => setBackToArticles(true)}
          className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
        >
          Back to Articles
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">
          Article Permissions (ID: {articleId})
        </h2>
        <button
          onClick={() => setBackToArticles(true)}
          className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-100"
        >
          Back to Articles
        </button>
      </div>

      {/* Grant Permission Form */}
      {showGrantForm && (
        <div className="bg-white rounded-lg shadow p-6 border">
          <h3 className="text-lg font-semibold mb-4">Grant New Permission</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type
              </label>
              <div className="flex gap-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    checked={selectedType === 'group'}
                    onChange={() => setSelectedType('group')}
                    className="mr-2"
                  />
                  Group
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    checked={selectedType === 'user'}
                    onChange={() => setSelectedType('user')}
                    className="mr-2"
                  />
                  User
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Select {selectedType === 'group' ? 'Group' : 'User'}
              </label>
              <select
                value={selectedId || ''}
                onChange={(e) => setSelectedId(parseInt(e.target.value))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="">Choose {selectedType}...</option>
                {availableOptions.map(opt => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Permission Level
              </label>
              <select
                value={permissionLevel}
                onChange={(e) => setPermissionLevel(e.target.value as 'view' | 'edit' | 'admin')}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="view">View</option>
                <option value="edit">Edit</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleGrantPermission}
                disabled={selectedId === null}
                className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
              >
                Grant
              </button>
              <button
                onClick={() => setShowGrantForm(false)}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-100"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Current Permissions */}
      <div className="flex gap-4">
        <button
          onClick={() => setShowGrantForm(!showGrantForm)}
          className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
        >
          {showGrantForm ? 'Cancel' : 'Grant Permission'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Group Permissions */}
        <div className="bg-white rounded-lg shadow border p-6">
          <h3 className="text-lg font-semibold mb-4">Group Permissions</h3>
          <div className="space-y-2">
            {permissions.groupPermissions?.length === 0 ? (
              <p className="text-gray-500 text-sm">No group permissions assigned</p>
            ) : (
              permissions.groupPermissions.map((gp: any) => (
                <div key={gp.groupId} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <div>
                    <div className="font-medium">{gp.groupName}</div>
                    <div className="text-sm text-gray-500">Level: {gp.permissionLevel}</div>
                  </div>
                  <button
                    onClick={() => handleRemovePermission('group', gp.groupId)}
                    className="px-3 py-1 text-sm text-red-600 border border-red-200 rounded hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* User Permissions */}
        <div className="bg-white rounded-lg shadow border p-6">
          <h3 className="text-lg font-semibold mb-4">User Permissions</h3>
          <div className="space-y-2">
            {permissions.userPermissions?.length === 0 ? (
              <p className="text-gray-500 text-sm">No user permissions assigned</p>
            ) : (
              permissions.userPermissions.map((up: any) => (
                <div key={up.userId} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <div>
                    <div className="font-medium">{up.userName}</div>
                    <div className="text-sm text-gray-500">Level: {up.permissionLevel}</div>
                  </div>
                  <button
                    onClick={() => handleRemovePermission('user', up.userId)}
                    className="px-3 py-1 text-sm text-red-600 border border-red-200 rounded hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}