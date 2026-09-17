// web/src/pages/admin/ImportModeModal.tsx
import { useState } from 'react';
import api from '../../api/client';
import { useToast } from '../../contexts/ToastContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (result: any) => void;
  jsonData: any;
}

export default function ImportModeModal({ isOpen, onClose, onSuccess, jsonData }: Props) {
  const [selectedMode, setSelectedMode] = useState<'merge' | 'override'>('merge');
  const [isImporting, setIsImporting] = useState(false);
  const { success, error: showError, info } = useToast();

  const handleImport = async () => {
    setIsImporting(true);
    try {
      // Add mode to the JSON data
      const payload = {
        ...jsonData,
        mode: selectedMode === 'merge' ? 0 : 1,
      };

      const res = await api.post('/groups/import-json', payload);
      
      success(`Import complete! Created: ${res.data.groupsCreated}, Updated: ${res.data.groupsUpdated}`);
      onSuccess(res.data);
      onClose();
    } catch (err: any) {
      showError(`Import failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-lg w-full shadow-xl">
        <h3 className="text-xl font-bold mb-4 text-gray-900">Import Group Tree</h3>
        
        <div className="mb-6">
          <p className="text-gray-600 mb-4">
            Choose how you want to import this group structure:
          </p>
          
          {/* Merge Option */}
          <label className={`
            flex items-start gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all
            ${selectedMode === 'merge' 
              ? 'border-purple-500 bg-purple-50' 
              : 'border-gray-200 hover:border-gray-300'}
          `}>
            <input
              type="radio"
              name="importMode"
              value="merge"
              checked={selectedMode === 'merge'}
              onChange={() => setSelectedMode('merge')}
              className="mt-1"
            />
            <div className="flex-1">
              <div className="font-semibold text-gray-900">Merge</div>
              <p className="text-sm text-gray-600 mt-1">
                Add new groups without removing existing ones. Groups with matching names will be updated.
              </p>
            </div>
          </label>
          
          {/* Override Option */}
          <label className={`
            flex items-start gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all
            ${selectedMode === 'override' 
              ? 'border-red-500 bg-red-50' 
              : 'border-gray-200 hover:border-gray-300'}
          `}>
            <input
              type="radio"
              name="importMode"
              value="override"
              checked={selectedMode === 'override'}
              onChange={() => setSelectedMode('override')}
              className="mt-1"
            />
            <div className="flex-1">
              <div className="font-semibold text-red-700">Override (Will Delete ALL Groups)</div>
              <p className="text-sm text-gray-600 mt-1">
                Delete all existing groups and user assignments first, then import the new tree.
              </p>
            </div>
          </label>
        </div>
        
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isImporting}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={isImporting}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
          >
            {isImporting ? 'Importing...' : 'Import'}
          </button>
        </div>
      </div>
    </div>
  );
}