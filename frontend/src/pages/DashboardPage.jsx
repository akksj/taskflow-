import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { useAuthStore } from '../store/authStore';
import { useBoardStore } from '../store/boardStore';
import CreateBoardModal from '../components/CreateBoardModal';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { boards, fetchBoards, createBoard } = useBoardStore();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalBoards: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
  });
  const [myTasks, setMyTasks] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        await fetchBoards();
        const res = await api.get('/tasks/dashboard');
        setStats(res.data.data.stats);
        setMyTasks(res.data.data.myTasks);
        setRecentActivity(res.data.data.recentActivity);
      } catch (err) {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [fetchBoards]);

  const handleCreateBoard = async (data) => {
    const res = await createBoard(data);
    if (res.success) {
      toast.success('Board created!');
      setShowCreateModal(false);
      navigate(`/boards/${res.board._id}`);
    } else {
      toast.error(res.message || 'Failed to create board');
    }
  };

  const statCards = [
    { label: 'Total Projects', value: stats.totalBoards, color: 'bg-primary-500/10 text-primary-500', icon: '📁' },
    { label: 'Total Tasks', value: stats.totalTasks, color: 'bg-blue-500/10 text-blue-500', icon: '📋' },
    { label: 'Completed Tasks', value: stats.completedTasks, color: 'bg-green-500/10 text-green-500', icon: '✅' },
    { label: 'Pending Tasks', value: stats.pendingTasks, color: 'bg-amber-500/10 text-amber-500', icon: '⏳' },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dark-900 dark:text-white">
            Welcome back, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-dark-500 dark:text-dark-400 text-sm mt-1">
            Here&apos;s what&apos;s happening across your projects today.
          </p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary self-start sm:self-auto">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create New Board
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card p-5 h-28 skeleton" />
            ))
          : statCards.map((s) => (
              <div key={s.label} className="card p-5 flex items-center justify-between hover:shadow-card-hover transition-shadow">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-dark-400">{s.label}</p>
                  <p className="text-3xl font-bold text-dark-900 dark:text-white mt-1">{s.value}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${s.color}`}>
                  {s.icon}
                </div>
              </div>
            ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* My Assigned Tasks */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-dark-900 dark:text-white">My Assigned Tasks</h2>
            <Link to="/boards" className="text-xs font-medium text-primary-500 hover:text-primary-600">
              View all boards →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl skeleton" />
              ))}
            </div>
          ) : myTasks.length === 0 ? (
            <div className="text-center py-10 text-dark-400 text-sm">
              No tasks assigned to you yet. Open a board to get started!
            </div>
          ) : (
            <div className="space-y-2.5">
              {myTasks.map((task) => (
                <Link
                  key={task._id}
                  to={`/boards/${task.boardId?._id}`}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-dark-100 dark:border-dark-700/60 hover:bg-dark-50 dark:hover:bg-dark-800/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: task.boardId?.coverColor || '#6366f1' }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-dark-900 dark:text-white truncate">
                        {task.title}
                      </p>
                      <p className="text-xs text-dark-400 truncate">
                        {task.boardId?.title} • {task.columnId?.title}
                      </p>
                    </div>
                  </div>
                  <span className={`priority-${task.priority || 'medium'} flex-shrink-0`}>
                    {task.priority || 'medium'}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card p-6">
          <h2 className="text-lg font-bold text-dark-900 dark:text-white mb-4">Recent Activity</h2>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 rounded-xl skeleton" />
              ))}
            </div>
          ) : recentActivity.length === 0 ? (
            <p className="text-center py-10 text-dark-400 text-sm">No recent activity yet.</p>
          ) : (
            <div className="space-y-3.5">
              {recentActivity.map((item) => (
                <Link
                  key={item._id}
                  to={`/boards/${item.boardId?._id}`}
                  className="flex items-start gap-3 group"
                >
                  <img
                    src={item.createdBy?.avatar || user?.avatar}
                    alt=""
                    className="w-7 h-7 rounded-full mt-0.5 flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-dark-800 dark:text-dark-200 leading-snug">
                      <span className="font-semibold">{item.createdBy?.name || 'Someone'}</span>{' '}
                      updated <span className="font-medium text-primary-500 group-hover:underline">{item.title}</span>
                    </p>
                    <p className="text-[11px] text-dark-400 mt-0.5">
                      {item.boardId?.title} •{' '}
                      {formatDistanceToNow(new Date(item.updatedAt), { addSuffix: true })}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Boards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-dark-900 dark:text-white">Your Boards</h2>
          <Link to="/boards" className="text-xs font-medium text-primary-500 hover:text-primary-600">
            Manage boards →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {boards.slice(0, 6).map((board) => (
            <Link
              key={board._id}
              to={`/boards/${board._id}`}
              className="card p-5 hover:border-primary-400 dark:hover:border-primary-500 hover:shadow-card-hover transition-all group"
            >
              <div className="flex items-center gap-3 mb-2">
                <div
                  className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: board.coverColor || '#6366f1' }}
                />
                <h3 className="font-semibold text-dark-900 dark:text-white truncate group-hover:text-primary-500 transition-colors">
                  {board.title}
                </h3>
              </div>
              <p className="text-xs text-dark-400 line-clamp-2 mb-4">
                {board.description || 'No description'}
              </p>
              <div className="flex items-center justify-between text-xs text-dark-400">
                <span>{board.taskCount ?? 0} tasks</span>
                <span>{(board.members?.length || 0) + 1} members</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {showCreateModal && (
        <CreateBoardModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateBoard}
        />
      )}
    </div>
  );
}
