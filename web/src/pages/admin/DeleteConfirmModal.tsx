// web/src/pages/admin/DeleteConfirmModal.tsx
import { useToast } from '../../contexts/ToastContext';
import api from '../../api/client';
import { useState } from 'react';

interface Props {
  group: { id: number; name: string; children: any[] };
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function DeleteConfirmModal({ group, isOpen, onClose, onSuccess }: Props) {
  const { success, error: showError } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    setIsDeleting(true);
    try {
      await api.delete(`/groups/${group.id}`);
      success(`"${group.name}" deleted`);
      onSuccess();
      onClose();
    } catch (err: any) {
      showError(err.response?.data?.message || 'Delete failed');
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <h3 className="text-lg font-bold mb-2">Delete Group?</h3>
        <p className="text-gray-600 mb-4">
          Are you sure you want to delete "{group.name}"?
          {group.children?.length > 0 && (
            <span className="block mt-2 text-red-600">
              This group has {group.children.length} subgroup(s). Move them first!
            </span>
          )}
        </p>
        
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={isDeleting || group.children?.length > 0}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}