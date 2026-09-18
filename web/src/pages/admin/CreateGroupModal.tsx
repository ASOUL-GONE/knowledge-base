import { useState, useEffect, useMemo } from 'react';
import api from '../../api/client';
import { useToast } from '../../contexts/ToastContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  parentGroupId?: number | null;
  allGroups?: GroupTreeNode[];
  parentGroupName?: string;
}

export default function CreateGroupModal({ isOpen, onClose, onSuccess, parentGroupId, allGroups, parentGroupName}: Props) {
  const [name, setName] = useState('');
  const [parentGroupIdField, setParentGroupIdField] = useState<number | ''>('');
  const [metadataJson, setMetadataJson] = useState('{}');
  const [isCreating, setIsCreating] = useState(false);
  const [groups, setGroups] = useState<GroupTreeNode[]>([]);
  const { success, error: showError } = useToast();

  // Load groups
  useEffect(() => {
    if (isOpen) {
      if (allGroups && allGroups.length > 0) {
        setGroups(allGroups);
      } else {
        api.get('/groups/tree').then(res => setGroups(res.data));
      }
    }
  }, [isOpen, allGroups]);


   // Helper to flatten tree for dropdown
  const flattenGroups = (nodes: GroupTreeNode[], depth = 0): Array<{ id: number; name: string; indent: string }> => {
    const result: Array<{ id: number; name: string; indent: string }> = [];
    for (const node of nodes) {
      result.push({
        id: node.id,
        name: `${'  '.repeat(depth)}${node.name}`,
        indent: ''
      });
      if (node.children) {
        result.push(...flattenGroups(node.children, depth + 1));
      }
    }
    return result;
  };

  const flatGroups = useMemo(() => flattenGroups(groups), [groups]);

  useEffect(() => {    
    if (isOpen && parentGroupId && flatGroups.length > 0) {
      const groupExists = flatGroups.some(g => g.id === parentGroupId);
      if (groupExists) {
        setParentGroupIdField(parentGroupId);
      }
    }
  }, [isOpen, parentGroupId, flatGroups]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      await api.post('/groups', {
        name,
        parentGroupId: parentGroupIdField || null,
        metadataJson: metadataJson === '{}' ? undefined : metadataJson
      });
      
      success('Group created successfully');
      onSuccess();
      onClose();
      setName('');
      setParentGroupIdField('');
      setMetadataJson('{}');
    } catch (err: any) {
      showError(`Failed to create group: ${err.response?.data?.message || err.message}`);
    } finally {
      setIsCreating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
        <h3 className="text-xl font-bold mb-4 text-gray-900">Create New Group</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
        {parentGroupId && parentGroupName ? (
        <div className="mb-4 bg-purple-50 border border-purple-200 rounded-lg p-3">
            <div className="text-sm text-purple-900">
            <span className="font-medium">Creating as child of:</span>
            <span className="ml-2 font-bold">{parentGroupName}</span>
            </div>
            <p className="text-xs text-purple-700 mt-1">
            This group will be nested under "{parentGroupName}"
            </p>
        </div>
        ) : null}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Group Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={255}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="e.g., Engineering"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Parent Group (optional)
            </label>
            <select
                key={flatGroups.length}
                value={parentGroupIdField}
                onChange={(e) => setParentGroupIdField(e.target.value ? Number(e.target.value) : '')}
                disabled={!!parentGroupId && !parentGroupIdField}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 disabled:bg-gray-100 disabled:text-gray-500"
              >
                <option value="">None (Root Level)</option>
                {flatGroups.map(g => (
                  <option 
                    key={g.id} 
                    value={g.id}
                    style={{
                      fontWeight: g.id === parentGroupId ? 'bold' : 'normal',
                      backgroundColor: g.id === parentGroupId ? '#f3e8ff' : 'transparent'
                    }}
                  >
                    {g.id === parentGroupId ? '' : ''}{g.name}
                  </option>
                ))}
              </select>
            <p className="text-xs text-gray-500 mt-1">Leave empty for top-level group</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Metadata (JSON, optional)
            </label>
            <textarea
              value={metadataJson}
              onChange={(e) => setMetadataJson(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder='{"department":"tech","cost_center":"ENG-001"}'
            />
            <p className="text-xs text-gray-500 mt-1">Must be valid JSON</p>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isCreating}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
            >
              {isCreating ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}