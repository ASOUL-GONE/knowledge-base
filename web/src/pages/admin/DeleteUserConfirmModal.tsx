// web/src/pages/admin/DeleteUserConfirmModal.tsx
import { useState } from 'react';
import type { User } from '../../api/types';
import { useToast } from '../../contexts/ToastContext';
import api from '../../api/client';

interface Props {
  user: User;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentUserEmail?: string;
}

export default function DeleteUserConfirmModal({ user, isOpen, onClose, onSuccess, currentUserEmail }: Props) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { success, error: showError } = useToast();

  const handleDelete = async () => {
    console.log('Modal handleDelete called for user:', user.id, user.name);
    setIsDeleting(true);
    try {
      console.log('Sending DELETE to:', `/users/${user.id}`);
      const response = await api.delete(`/users/${user.id}`);
      console.log('Success response:', response);
      success(`User "${user.name}" deleted`);
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Delete API failed:', err);
      console.error('Response data:', err.response?.data);
      console.error('Status:', err.response?.status);
      showError(err.response?.data?.message || 'Failed to delete user');
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isOpen) return null;

  const isCurrentUser = user.email === currentUserEmail;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.732-1.306-1.426-2.502-2.502-2.502H6.768C5.692 1.498 5 2.694 5 4l.002 12c0 1.306.692 2.502 1.732 2.502z" />
            </svg>
          </div>
          
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete User?</h3>
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to delete <strong>{user.name}</strong> ({user.email})?
            </p>
            
            {isCurrentUser && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                <p className="text-xs text-yellow-800 font-medium">Warning</p>
                <p className="text-xs text-yellow-700 mt-1">
                  You are deleting your own account.
                </p>
              </div>
            )}
            
            <p className="text-xs text-red-600 mb-6">
              This action cannot be undone.
            </p>
            
            <div className="flex justify-end gap-2">
              <button
                onClick={onClose}
                disabled={isDeleting}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"
              >
                Cancel
              </button>
              
              <button
                onClick={handleDelete}
                disabled={isDeleting || isCurrentUser}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? 'Deleting...' : 'Delete User'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}