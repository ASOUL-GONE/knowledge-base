// web/src/pages/admin/GroupTreeManager.tsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import { DndContext, pointerWithin } from '@dnd-kit/core';
import type { DragStartEvent, DragEndEvent } from '@dnd-kit/core';
import api from '../../api/client';
import type { GroupTreeNode } from '../../api/types';
import SortableGroupItem from './SortableGroupItem';
import ImportModeModal from './ImportModeModal';
import CreateGroupModal from './CreateGroupModal';
import GroupContextMenu from './GroupContextMenu';
import { useToast } from '../../contexts/ToastContext';

export default function GroupTreeManager() {
  const { success, error: showError, info } = useToast();
  const [treeData, setTreeData] = useState<GroupTreeNode[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [overGroup, setOverGroup] = useState<GroupTreeNode | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [uploadedJson, setUploadedJson] = useState<any>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [parentGroupIdForCreate, setParentGroupIdForCreate] = useState<number | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [contextMenuGroupName, setContextMenuGroupName] = useState<string>('');
  const fetchTree = useCallback(async () => {
    try {
      const res = await api.get('/groups/tree');
      setTreeData(res.data);
    } catch (err) {
      showError('Failed to load group tree');
    }
  }, [showError]);

  useState(() => {
    fetchTree();
  });

  const findNode = useCallback((nodes: GroupTreeNode[], id: number): GroupTreeNode | null => {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = findNode(node.children, id);
        if (found) return found;
      }
    }
    return null;
  }, []);

  const handleGroupRightClick = (e: React.MouseEvent, groupId: number, groupName: string) => {
    console.log('handleGroupRightClick:', { groupId, groupName });
    setContextMenu({
      x: e.clientX,
      y: e.clientY
    });
    setParentGroupIdForCreate(groupId);
    setContextMenuGroupName(groupName);
  };

  const getAllDescendantIds = useCallback((node: GroupTreeNode): number[] => {
    const ids: number[] = [];
    if (node.children) {
      for (const child of node.children) {
        ids.push(child.id);
        ids.push(...getAllDescendantIds(child));
      }
    }
    return ids;
  }, []);

  const getAllGroupsWithChildren = useCallback((nodes: GroupTreeNode[]): number[] => {
    const ids: number[] = [];
    nodes.forEach(node => {
      if (node.children && node.children.length > 0) {
        ids.push(node.id);
        ids.push(...getAllGroupsWithChildren(node.children));
      }
    });
    return ids;
  }, []);

  const toggleExpand = useCallback((id: number) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleExpandAll = useCallback(() => {
    const allIds = getAllGroupsWithChildren(treeData);
    setExpandedIds(new Set(allIds));
    success('All groups expanded');
  }, [treeData, getAllGroupsWithChildren, success]);

  const handleCollapseAll = useCallback(() => {
    setExpandedIds(new Set());
    success('All groups collapsed');
  }, [success]);

  const handleDragStart = (event: DragStartEvent) => {
    setIsProcessing(true);
  };

  const handleDragOver = (event: any) => {
    const { over } = event;
    if (over?.id && typeof over.id === 'number') {
      const overNode = findNode(treeData, Number(over.id));
      setOverGroup(overNode);
      
      if (overNode && overNode.children && !expandedIds.has(Number(over.id))) {
        setExpandedIds(prev => new Set(prev).add(Number(over.id)));
      }
    } else {
      setOverGroup(null);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    
    setIsProcessing(false);
    setOverGroup(null);
    
    if (!over) {
      info('Dropped outside - no changes');
      return;
    }

    if (active.id === over.id) {
      info('Same position - no changes');
      return;
    }

    const draggedId = Number(active.id);
    const overId = Number(over.id);

    const draggedNode = findNode(treeData, draggedId);
    const overNode = findNode(treeData, overId);
    
    if (!draggedNode || !overNode) {
      showError('Could not find groups');
      return;
    }

    const draggedDescendants = getAllDescendantIds(draggedNode);
    
    if (draggedDescendants.includes(overId)) {
      showError(`Cannot move "${draggedNode.name}" under "${overNode.name}": Would create circular dependency`);
      return;
    }

    try {
      await api.put(`/groups/${draggedId}`, { 
        parentGroupId: overId 
      });

      success(`Moved "${draggedNode.name}" under "${overNode.name}"`);
      fetchTree();
      
    } catch (err: any) {
      showError(`Move failed: ${err.response?.data?.message || err.message}`);
      fetchTree();
    }
  };

  const handleDragCancel = () => {
    setIsProcessing(false);
    setOverGroup(null);
  };

  const handleCreateGroupSuccess = () => {
    fetchTree();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      const text = await file.text();
      const jsonData = JSON.parse(text);
      
      if (!jsonData.groups || !Array.isArray(jsonData.groups)) {
        throw new Error('Invalid JSON format');
      }
      
      setUploadedJson(jsonData);
      setShowImportModal(true);
    } catch (err: any) {
      showError(`Import failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImportSuccess = (result: any) => {
    fetchTree();
  };

  const totalGroups = useMemo(() => {
    let count = 0;
    const traverse = (nodes: GroupTreeNode[]) => {
      nodes.forEach(node => {
        count++;
        if (node.children) traverse(node.children);
      });
    };
    traverse(treeData);
    return count;
  }, [treeData]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold">Group Structure</h2>
          <p className="text-sm text-gray-600 mt-1">
            {treeData.length} top-level groups • {totalGroups} total • Click arrows to expand/collapse
          </p>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={handleExpandAll}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-100"
          >
            Expand All
          </button>
          
          <button
            onClick={handleCollapseAll}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-100"
          >
            Collapse All
          </button>

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-3 py-2 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            Create Group
          </button>

          <label className="px-3 py-2 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 cursor-pointer">
            Import JSON
            <input
              type="file"
              accept=".json"
              onChange={handleFileSelect}
              className="hidden"
              disabled={isProcessing}
            />
          </label>
          
          <button
            onClick={fetchTree}
            disabled={isProcessing}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {overGroup && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 bg-purple-50 border-2 border-purple-400 border-dashed rounded-lg p-3 shadow-lg z-40 max-w-md w-full">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm text-purple-800">Drop on:</span>
              <span className="font-medium text-purple-900">{overGroup.name}</span>
              <span className="text-xs text-purple-600 bg-purple-100 px-2 py-0.5 rounded">(becomes child)</span>
            </div>
            <div className="text-sm text-purple-700 truncate">
              {overGroup.children?.length || 0} children
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow border p-6 overflow-auto max-h-[70vh]">
        <DndContext
          collisionDetection={pointerWithin}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          {treeData.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No groups yet. Import a JSON file or create your first group.
            </div>
          ) : (
            treeData.map((group) => (
              <SortableGroupItem
                key={group.id}
                group={group}
                depth={0}
                expandedIds={expandedIds}
                toggleExpand={toggleExpand}
                onUpdate={fetchTree}
                onRightClick={handleGroupRightClick}
              />
            ))
          )}
        </DndContext>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-medium text-blue-900 mb-2">How to Use</h3>
        <ul className="list-disc list-inside text-sm text-blue-800 space-y-1">
          <li>Click arrow icons to expand/collapse branches</li>
          <li>Use Expand All / Collapse All to manage large trees</li>
          <li>Drag a group onto another to nest it as a child</li>
          <li>During drag, hovering over collapsed parents auto-expands them</li>
          <li><strong>Import:</strong> Upload a JSON file with group structure</li>
          <li><strong>Merge Mode:</strong> Adds new groups without deleting existing ones</li>
          <li><strong>Override Mode:</strong> Deletes all groups and imports fresh tree</li>
        </ul>
        
        <div className="mt-4 pt-4 border-t border-blue-200">
          <p className="text-sm font-medium text-blue-900 mb-2">JSON Format Example:</p>
          <pre className="text-xs bg-white border border-blue-200 rounded p-3 overflow-x-auto text-gray-700">
      {`{
        "groups": [
          {
            "name": "Engineering",
            "metadataJson": "{}",
            "children": [
              { "name": "Frontend Team" },
              { "name": "Backend Team" }
            ]
          }
        ]
      }`}
          </pre>
          <p className="text-sm text-blue-700 mt-2 italic">
            <strong>Note:</strong> All field names must be lowercase. Use double quotes for strings.
            Escape any double quotes inside metadataJson like this: \"
          </p>
          <a 
            href="/sample-import-template.json"
            download="sample-groups.json"
            className="mt-2 inline-block text-sm text-purple-600 hover:text-purple-800 underline"
          >
            ⬇ Download sample JSON template
          </a>
        </div>
      </div>

      {showImportModal && uploadedJson && (
        <ImportModeModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          onSuccess={handleImportSuccess}
          jsonData={uploadedJson}
        />
      )}

      {/* Create Group Modal */}
      {showCreateModal && (
        <CreateGroupModal
          isOpen={showCreateModal}
          onClose={() => {
            setShowCreateModal(false);
            setParentGroupIdForCreate(null);
            setContextMenuGroupName('');
          }}
          onSuccess={handleCreateGroupSuccess}
          parentGroupId={parentGroupIdForCreate}
          parentGroupName={contextMenuGroupName}
          allGroups={treeData}
        />
      )}
      {/* Context Menu */}
      {contextMenu && (
        <GroupContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          groupId={parentGroupIdForCreate!}
          groupName={contextMenuGroupName}
          onCreateChild={(groupId, groupName) => {
            console.log('Creating child of:', { groupId, groupName });
            setParentGroupIdForCreate(groupId);
            setContextMenuGroupName(groupName);
            setShowCreateModal(true);
            setContextMenu(null);
          }}
          onClose={() => {
            setContextMenu(null);
          }}
        />
      )}
    </div>
  );
}