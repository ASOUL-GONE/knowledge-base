// web/src/pages/admin/SortableGroupItem.tsx
import { useSortable } from '@dnd-kit/sortable';
import { useState } from 'react';
import type { GroupTreeNode } from '../../api/types';
import AssignGroupAdminModal from './AssignGroupAdminModal';
import DeleteConfirmModal from './DeleteConfirmModal';
import api from '../../api/client';
import { useToast } from '../../contexts/ToastContext';

interface Props {
  group: GroupTreeNode;
  depth: number;
  expandedIds: Set<number>;
  toggleExpand: (id: number) => void;
  onUpdate: () => void;
  onRightClick?: (e: React.MouseEvent, groupId: number, groupName: string) => void;
}

export default function SortableGroupItem({ group, depth, expandedIds, toggleExpand, onUpdate, onRightClick }: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({ 
    id: group.id 
  });
  const handleRightClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('Sending to parent:', { id: group.id, name: group.name });
    onRightClick?.(e, group.id, group.name);
  };
  
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { success, error: showError } = useToast();
  const [showOptions, setShowOptions] = useState(false);

  const hasChildren = group.children && group.children.length > 0;
  const isExpanded = expandedIds.has(group.id);

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowDeleteConfirm(true);
  };

  const handleDeleteSuccess = async () => {
    console.log('handleDeleteSuccess called!');
    setIsDeleting(true);
    try {
      const response = await api.delete(`/groups/${group.id}`);
      success(`"${group.name}" deleted`);
      onUpdate();
    } catch (err: any) {
      if (err.response?.status !== 404) {
        showError(err.response?.data?.message || 'Delete failed');
      } else {
        success(`"${group.name}" deleted`);
      }
      onUpdate();
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleAssignAdminClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowAdminModal(true);
  };

  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleExpand(group.id);
  };

  return (
    <div onContextMenu={handleRightClick} ref={setNodeRef} className={`mb-1 relative ${isDragging ? 'z-50' : ''}`}>
      <div 
        className={`flex items-center gap-2 p-3 border rounded-lg bg-white transition-colors
          ${isDragging ? 'opacity-50' : 'hover:bg-purple-50'}
          ${depth > 0 ? 'ml-2' : ''}`}
        style={{ marginLeft: `${depth * 16}px` }}
      >
        {hasChildren ? (
          <button
            onClick={handleToggleExpand}
            className="w-6 h-6 flex items-center justify-center text-gray-400 hover:text-gray-600 flex-shrink-0"
          >
            <svg 
              className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        ) : (
          <div className="w-6 h-6 flex-shrink-0" />
        )}

        <button
          {...attributes}
          {...listeners}
          className="drag-handle flex-shrink-0 w-7 h-7 flex items-center justify-center cursor-grab text-gray-400 hover:text-gray-600 select-none rounded"
          title="Drag to move group"
        >
          ⋮⋮
        </button>
        
        <div className="flex-1 min-w-0">
          <div className="font-medium text-gray-900 truncate">{group.name}</div>
          <div className="text-xs text-gray-500">
            {group.children?.length || 0} {group.children?.length === 1 ? 'subgroup' : 'subgroups'}
            {group.slug && <span className="ml-2 text-gray-400">#{group.slug}</span>}
          </div>
        </div>

        <div className="flex gap-2 flex-shrink-0">
          <button
            onClick={handleAssignAdminClick}
            disabled={isDeleting}
            className="px-2 py-1 text-xs border border-purple-200 text-purple-700 rounded hover:bg-purple-100 disabled:opacity-50"
          >
            Admin
          </button>
          
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="px-2 py-1 text-xs text-red-600 border border-red-200 rounded hover:bg-red-50 disabled:opacity-50"
          >
            {isDeleting ? '...' : 'Delete'}
          </button>
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div className="mt-1 ml-4 border-l-2 border-gray-200 pl-2">
          {group.children.map((child) => (
            <SortableGroupItem
              key={child.id}
              group={child}
              depth={depth + 1}
              expandedIds={expandedIds}
              toggleExpand={toggleExpand}
              onUpdate={onUpdate}
              onRightClick={onRightClick}
            />
          ))}
        </div>
      )}

      {showAdminModal && (
        <AssignGroupAdminModal
          groupId={group.id}
          onClose={() => setShowAdminModal(false)}
          onUpdate={onUpdate}
        />
      )}
      
      {showDeleteConfirm && (
        <DeleteConfirmModal
          group={group}
          isOpen={showDeleteConfirm}
          onClose={() => setShowDeleteConfirm(false)}
          onSuccess={handleDeleteSuccess}
        />
      )}
    </div>
  );
}