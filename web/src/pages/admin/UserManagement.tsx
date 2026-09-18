// web/src/pages/admin/UserManagement.tsx
import { useState, useCallback, useEffect } from 'react';
import api from '../../api/client';
import type { User, GroupTreeNode } from '../../api/types';
import { useToast } from '../../contexts/ToastContext';
import { useAuthStore } from '../../stores/authStore';
import DeleteUserConfirmModal from './DeleteUserConfirmModal';

export default function UserManagement() {
  const { success, error: showError } = useToast();
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState<User[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [groups, setGroups] = useState<GroupTreeNode[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<number[]>([]);
  
  // New user form state
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch (err) {
      showError('Failed to load users');
    }
  }, [showError]);

  const fetchGroups = useCallback(async () => {
    try {
      const res = await api.get('/groups/tree');
      setGroups(res.data);
    } catch (err) {
      showError('Failed to load groups');
    }
  }, [showError]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openGroupModal = async (u: User) => {
    setSelectedUser(u);
    setSelectedGroupIds(u.groups?.map(g => g.id) || []); 
    await fetchGroups();
    setShowGroupModal(true);
  };

  const openDeleteModal = (u: User) => {
    setSelectedUser(u);
    setShowDeleteModal(true);
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      await api.post('/users', {
        email: newUserEmail,
        name: newUserName,
        password: newUserPassword
      });
      success('User created successfully');
      setShowAddModal(false);
      setNewUserEmail('');
      setNewUserName('');
      fetchUsers();
    } catch (err: any) {
      showError(`Failed to create user: ${err.response?.data?.message || err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAssignGroups = async (groupIds: number[]) => {
    if (!selectedUser) return;
    
    setIsProcessing(true);
    try {
      await api.put(`/groups/${selectedUser.id}/groups`, { 
        groupIds: selectedGroupIds 
      });
      success(`Updated groups for "${selectedUser.name}"`);
      setShowGroupModal(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (err: any) {
      showError(`Failed to update groups: ${err.response?.data?.message || err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold">User Management</h2>
          <p className="text-sm text-gray-600 mt-1">
            Manage users and their group assignments
          </p>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
            disabled={isProcessing}
          >
            Add User
          </button>
          
          <button
            onClick={fetchUsers}
            disabled={isProcessing}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
      </div>
      <div className="bg-white rounded-lg shadow border">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">User</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Email</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Groups</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                  No users found. Add your first user above.
                </td>
              </tr>
            ) : (
              users.map((usr) => (
                <tr key={usr.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{usr.name}</div>
                    <div className="text-xs text-gray-500">{usr.role}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{usr.email}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => openGroupModal(usr)}
                      className="text-sm text-purple-600 hover:text-purple-800 underline"
                    >
                      {usr.groups?.length || 0} groups • Manage
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {usr.id !== currentUser?.id && (
                      <button
                        onClick={() => openDeleteModal(usr)}
                        disabled={isProcessing}
                        className="px-3 py-1 text-sm text-red-600 border border-red-200 rounded hover:bg-red-50 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold mb-4">Add New User</h3>
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="John Doe"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="john@example.com"
                />
              </div>

              {/* ← ADD THIS PASSWORD FIELD */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password <span className="text-gray-500">(min 8 chars, upper, lower, digit)</span>
                </label>
                <input
                  type="password"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  required
                  minLength={8}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="SecurePassword123"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Groups Modal */}
      {showGroupModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-6 max-h-[80vh] overflow-auto">
            <h3 className="text-lg font-semibold mb-4">
              Assign Groups to "{selectedUser.name}"
            </h3>
            
            <div className="space-y-2 max-h-96 overflow-auto border rounded-lg p-4">
              {groups.flatMap(g => flattenTree(g)).map((group) => { // ← CHANGED: Flatten tree for display
                const isSelected = selectedGroupIds.includes(group.id); // ← NEW
                return (
                  <div
                    key={group.id}
                    className={`flex items-center gap-2 p-2 rounded transition-colors cursor-pointer
                      ${isSelected ? 'bg-purple-100 border-purple-300 border' : 'hover:bg-purple-50'}`} // ← CHANGED
                    onClick={() => setSelectedGroupIds(prev => 
                      isSelected ? prev.filter(id => id !== group.id) : [...prev, group.id]
                    )} // ← CHANGED: Toggle selection instead of alert
                    style={{ marginLeft: `${group.depth * 16}px` }} // ← CHANGED: Use group.depth
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => { e.stopPropagation(); setSelectedGroupIds(prev =>
                        isSelected ? prev.filter(id => id !== group.id) : [...prev, group.id]
                      ); }} // ← NEW: Checkbox control
                      className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{group.name}</div>
                      <div className="text-xs text-gray-500">
                        {group.childrenCount || 0} subgroups
                      </div>
                    </div>
                    {isSelected && <span className="text-sm text-purple-600 font-medium">✓</span>} {/* ← NEW */}
                  </div>
                );
              })}
            </div>
            
            <div className="flex justify-between items-center mt-4"> {/* ← CHANGED */}
              <div className="text-sm text-gray-600"> {/* ← NEW: Count display */}
                {selectedGroupIds.length} group{selectedGroupIds.length !== 1 ? 's' : ''} selected
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => {
                    if (selectedUser) {
                      setSelectedGroupIds(selectedUser.groups?.map(g => g.id) || []);
                    } // ← NEW: Reset to current groups
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
                >
                  Reset
                </button> {/* ← CHANGED: "Reset" instead of "Close" */}
                <button
                  onClick={() => setShowGroupModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
                >
                  Cancel
                </button> {/* ← CHANGED: "Cancel" added */}
                <button
                  onClick={() => handleAssignGroups(selectedGroupIds)} // ← CHANGED: Call with selected IDs
                  disabled={isProcessing}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                >
                  Save Changes
                </button> {/* ← NEW: Save button */}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedUser && (
        <DeleteUserConfirmModal
          user={selectedUser}
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false);
            setSelectedUser(null);
          }}
          onSuccess={fetchUsers}
          currentUserEmail={currentUser?.email}
        />
      )}
    </div>
  );
}

function getDepth(node: GroupTreeNode, nodes: GroupTreeNode[], depth = 0): number {
  for (const n of nodes) {
    if (n.id === node.id) return depth;
    if (n.children) {
      const found = getDepth(node, n.children, depth + 1);
      if (found >= 0) return found;
    }
  }
  return 0;
}

function flattenTree(node: GroupTreeNode, depth = 0): Array<GroupTreeNode & { depth: number, childrenCount: number }> {
  const result = [{
    ...node,
    depth,
    childrenCount: node.children?.length || 0
  }];
  
  if (node.children) {
    for (const child of node.children) {
      result.push(...flattenTree(child, depth + 1));
    }
  }
  
  return result;
}