import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBoardStore } from '../store/boardStore';
import { useAuthStore } from '../store/authStore';
import CreateBoardModal from '../components/CreateBoardModal';
import toast from 'react-hot-toast';

export default function BoardsPage() {
  const { boards, isLoading, fetchBoards, createBoard, deleteBoard } = useBoardStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchBoards();
  }, [fetchBoards]);

  const handleCreate = async (data) => {
    const res = await createBoard(data);
    if (res.success) {
      toast.success('Board created!');
      setShowCreateModal(false);
      navigate(`/boards/${res.board._id}`);
    } else {
      toast.error(res.message || 'Failed to create board');
    }
  };

  const handleDelete = async (e, boardId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('Delete this board and all its tasks? This cannot be undone.')) return;
    const res = await deleteBoard(boardId);
    if (res.success) {
      toast.success('Board deleted');
    } else {
      toast.error(res.message || 'Only the board owner can delete this board');
    }
  };

  const filtered = boards.filter((b) =>
    b.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-dark-900 dark:text-white">Boards</h1>
          <p className="text-sm text-dark-500 dark:text-dark-400">
            Create and manage your collaborative Kanban workspaces
          </p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary self-start sm:self-auto">
          + New Board
        </button>
      </div>

      {/* Search */}
      <div className="max-w-sm">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search boards..."
          className="input-field"
        />
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card h-40 skeleton" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-dark-500 dark:text-dark-400 mb-4">
            {search ? 'No boards match your search.' : 'You have no boards yet.'}
          </p>
          {!search && (
            <button onClick={() => setShowCreateModal(true)} className="btn-primary">
              Create Your First Board
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((board) => {
            const isOwner = board.owner?._id === user?._id || board.owner === user?._id;
            return (
              <Link
                key={board._id}
                to={`/boards/${board._id}`}
                className="card overflow-hidden hover:border-primary-400 dark:hover:border-primary-500 hover:shadow-card-hover transition-all flex flex-col group"
              >
                <div className="h-2" style={{ backgroundColor: board.coverColor || '#6366f1' }} />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-bold text-dark-900 dark:text-white group-hover:text-primary-500 transition-colors">
                        {board.title}
                      </h3>
                      {isOwner && (
                        <button
                          onClick={(e) => handleDelete(e, board._id)}
                          className="p-1 rounded-md text-dark-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                          title="Delete board"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-dark-500 dark:text-dark-400 line-clamp-2 mb-4">
                      {board.description || 'No description provided'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-dark-100 dark:border-dark-700/60 text-xs text-dark-400">
                    <span>
                      {board.completedCount ?? 0}/{board.taskCount ?? 0} completed
                    </span>
                    <span>{(board.members?.length || 0) + 1} members</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {showCreateModal && (
        <CreateBoardModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreate}
        />
      )}
    </div>
  );
}
