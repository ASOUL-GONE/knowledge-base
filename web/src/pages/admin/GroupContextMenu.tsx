interface Props {
  x: number;
  y: number;
  groupId: number;
  groupName: string;
  onCreateChild: (groupId: number, groupName: string) => void;
  onClose: () => void;
}

export default function GroupContextMenu({ x, y, groupId, groupName, onCreateChild, onClose }: Props) {

  return (
    <div
      className="fixed z-50 bg-white border border-gray-300 shadow-xl rounded-lg py-2 min-w-[180px]"
      style={{ left: x, top: y }}
      onClick={onClose}
    >
      <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-200">
        {groupName}
      </div>
      
      <button
        onClick={() => {
          onCreateChild(groupId, groupName);
          onClose();
        }}
        className="w-full text-left px-3 py-2 text-sm hover:bg-purple-50 hover:text-purple-700"
      >
        ➕ Create Child Group
      </button>
      
      <button
        onClick={onClose}
        className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
      >
        Cancel
      </button>
    </div>
  );
}