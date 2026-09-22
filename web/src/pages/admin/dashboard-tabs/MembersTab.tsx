// web/src/pages/admin/dashboard-tabs/MembersTab.tsx
import { useState, useEffect, useCallback } from 'react';
import api from '../../../api/client';
import type { User } from '../../../api/types';
import { useToast } from '../../../contexts/ToastContext';
import { useAuthStore } from '../../../stores/authStore';

interface MembersTabProps {
  groupId: number;
  onSuccess?: () => void;
  onError?: (msg: string) => void;
}

export default function MembersTab({ groupId, onSuccess, onError }: MembersTabProps) {
  const { success, error: showError } = useToast();
  const [members, setMembers] = useState<User[]>([]);
  const { user: currentUser } = useAuthStore();
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [membersRes, usersRes] = await Promise.all([
        api.get(`/groups/${groupId}/members`),
        api.get('/users')
      ]);
      setMembers(membersRes.data);
      setAllUsers(usersRes.data);
    } catch (err: any) {
      onError?.(`Failed to load data: ${err.response?.data?.message || err.message}`);
    }
  }, [groupId, onError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddUser = async (userId: number) => {
    try {
      await api.post(`/groups/${groupId}/assign`, { userId });
      success('User added to group');
      setShowAddModal(false);
      fetchData();
      onSuccess?.();
    } catch (err: any) {
      onError?.(`Failed to add user: ${err.response?.data?.message || err.message}`);
    }
  };

  const handleRemoveUser = async (userId: number) => {
    try {
      await api.delete(`/groups/${groupId}/users/${userId}`);
      success('User removed from group');
      fetchData();
      onSuccess?.();
    } catch (err: any) {
      onError?.(`Failed to remove user: ${err.response?.data?.message || err.message}`);
    }
  };

  const filteredUsers = allUsers.filter(u =>
    !members.some(m => m.id === u.id) &&
    (u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
     u.email?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Group Members</h2>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
        >
          Add Member
        </button>
      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold mb-4">Add User to Group</h3>
            
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />

            <div className="max-h-64 overflow-auto space-y-2">
              {filteredUsers.length === 0 ? (
                <p className="text-gray-500 text-sm p-2">No users found matching "{searchTerm}"</p>
              ) : (
                filteredUsers.map((user) => (
                    
                  <div
                    key={user.id}
                    className="flex justify-between items-center p-2 hover:bg-gray-50 rounded cursor-pointer"
                  >
                    <div>
                      <div className="font-medium">{user.name}</div>
                      <div className="text-sm text-gray-500">{user.email}</div>
                    </div>
                    <button
                      onClick={() => handleAddUser(user.id)}
                      className="px-3 py-1 text-sm bg-purple-600 text-white rounded hover:bg-purple-700"
                    >
                      Add
                    </button>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => { setShowAddModal(false); setSearchTerm(''); }}
              className="mt-4 px-4 py-2 border border-gray-300 rounded hover:bg-gray-100 w-full"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Members Table */}
      <div className="bg-white rounded-lg shadow border">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Name</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Email</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Role</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                  No members in this group yet.
                </td>
              </tr>
            ) : (
              members.map((member) => {

                 const isCurrentUser = currentUser?.userId === member.userId;
                
                return (
                <tr key={member.userId} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{member.name}</td>
                    <td className="px-4 py-3 text-gray-700">{member.email}</td>
                    <td className="px-4 py-3">
                    <span className="px-2 py-1 text-xs rounded-full bg-purple-100 text-purple-800">
                        {member.role}
                    </span>
                    {isCurrentUser && (
                        <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-800">
                          You
                        </span>
                    )}
                    </td>
                    <td className="px-4 py-3 text-right">
                    {isCurrentUser ? (
                        <span className="text-xs text-gray-500">Current User</span>
                      ) : (
                        <button
                          onClick={() => handleRemoveUser(member.userId)}
                          className="px-3 py-1 text-sm text-red-600 border border-red-200 rounded hover:bg-red-50"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}