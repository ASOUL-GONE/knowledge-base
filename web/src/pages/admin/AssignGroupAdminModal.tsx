// web/src/pages/admin/AssignGroupAdminModal.tsx
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/client';
import type { User } from '../../api/types';
import { useToast } from '../../contexts/ToastContext';

interface Props {
  groupId: number;
  onClose: () => void;
  onUpdate: () => void;
}

export default function AssignGroupAdminModal({ groupId, onClose, onUpdate }: Props) {
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const { success, error: showError } = useToast();

  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await api.get('/users');
      return res.data as User[];
    },
  });

  const handleSubmit = async () => {
    if (!selectedUserId || !groupId) return;
    
    setLoading(true);
    try {
      await api.patch(`/users/${selectedUserId}/role`, 'admin');
      
      try {
        await api.post(`/groups/${groupId}/assign`, { userId: selectedUserId });
      } catch (err: any) {
        if (!err.response?.data?.message?.includes('already assigned')) {
          throw err;
        }
      }
      
      success('User assigned as group admin!');  // Use toast instead of alert
      onClose();
      onUpdate();
    } catch (err: any) {
      showError(`Failed: ${err.response?.data?.message || err.message}`);  // Use toast instead of alert
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
        <h2 className="text-xl font-bold mb-4 text-gray-900">Assign Group Admin</h2>
        
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select User
          </label>
          <select
            value={selectedUserId || ''}
            onChange={(e) => setSelectedUserId(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="">Select a user...</option>
            {users?.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} ({user.email})
              </option>
            ))}
          </select>
        </div>
        
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!selectedUserId || loading}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
          >
            {loading ? 'Assigning...' : 'Assign Admin'}
          </button>
        </div>
      </div>
    </div>
  );
}