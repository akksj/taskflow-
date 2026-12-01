import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import toast from 'react-hot-toast';

import { useBoardStore } from '../store/boardStore';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';
import { getSocket, connectSocket, joinBoard, leaveBoard } from '../services/socket';

import KanbanColumn from '../components/KanbanColumn';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import ShareBoardModal from '../components/ShareBoardModal';
import OnlineUsers from '../components/OnlineUsers';

export default function KanbanBoardPage() {
  const { id: boardId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuthStore();

  const {
    currentBoard,
    columns,
    tasks,
    isLoading,
    error,
    fetchBoard,
    addColumn,
    updateColumn,
    removeColumn,
    addTask,
    updateTask,
    removeTask,
    moveTaskLocally,
    getColumnTasks,
    clearBoard,
  } = useBoardStore();

  const [activeTask, setActiveTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [socketConnected, setSocketConnected] = useState(true);
  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Combine owner + members for assignee picker
  const boardMembers = useMemo(() => {
    if (!currentBoard) return [];
    const list = [];
    if (currentBoard.owner) list.push(currentBoard.owner);
    if (currentBoard.members) {
      currentBoard.members.forEach((m) => {
        if (m.user && !list.some((u) => u._id === m.user._id)) {
          list.push(m.user);
        }
      });
    }
    return list;
  }, [currentBoard]);

  // Fetch board on mount/change
  useEffect(() => {
    fetchBoard(boardId);
    return () => clearBoard();
  }, [boardId, fetchBoard, clearBoard]);

  // Socket.io real-time collaboration
  useEffect(() => {
    const socket = getSocket() || (token ? connectSocket(token) : null);
    if (!socket) return;

    const handleConnect = () => {
      setSocketConnected(true);
      joinBoard(boardId);
    };

    const handleDisconnect = () => {
      setSocketConnected(false);
    };

    if (socket.connected) {
      handleConnect();
    }

    const onBoardUsers = ({ users }) => setOnlineUsers(users || []);

    const onUserJoined = ({ user }) => {
      setOnlineUsers((prev) => {
        if (prev.some((u) => u.socketId === user.socketId)) return prev;
        return [...prev, user];
      });
      toast(`${user.name} joined the board`, { icon: '👋', duration: 2500 });
    };

    const onUserLeft = ({ socketId }) => {
      setOnlineUsers((prev) => prev.filter((u) => u.socketId !== socketId));
    };

    const onTaskCreated = ({ task }) => addTask(task);
    const onTaskUpdated = ({ task }) => {
      updateTask(task);
      setSelectedTask((prev) => (prev?._id === task._id ? task : prev));
    };
    const onTaskDeleted = ({ taskId }) => {
      removeTask(taskId);
      setSelectedTask((prev) => (prev?._id === taskId ? null : prev));
    };
    const onTaskMoved = ({ task }) => {
      // Sync authoritative task from server
      updateTask(task);
    };
    const onColumnCreated = ({ column }) => addColumn(column);
    const onColumnUpdated = ({ column }) => updateColumn(column);
    const onColumnDeleted = ({ columnId }) => removeColumn(columnId);

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('board:users', onBoardUsers);
    socket.on('user:joined', onUserJoined);
    socket.on('user:left', onUserLeft);
    socket.on('task:created', onTaskCreated);
    socket.on('task:updated', onTaskUpdated);
    socket.on('task:deleted', onTaskDeleted);
    socket.on('task:moved', onTaskMoved);
    socket.on('column:created', onColumnCreated);
    socket.on('column:updated', onColumnUpdated);
    socket.on('column:deleted', onColumnDeleted);

    return () => {
      leaveBoard(boardId);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('board:users', onBoardUsers);
      socket.off('user:joined', onUserJoined);
      socket.off('user:left', onUserLeft);
      socket.off('task:created', onTaskCreated);
      socket.off('task:updated', onTaskUpdated);
      socket.off('task:deleted', onTaskDeleted);
      socket.off('task:moved', onTaskMoved);
      socket.off('column:created', onColumnCreated);
      socket.off('column:updated', onColumnUpdated);
      socket.off('column:deleted', onColumnDeleted);
    };
  }, [boardId, token, addTask, updateTask, removeTask, addColumn, updateColumn, removeColumn]);

  // ── Column Handlers ──
  const handleAddColumn = async (e) => {
    e.preventDefault();
    const title = newColumnTitle.trim();
    if (!title) return;
    try {
      const res = await api.post(`/boards/${boardId}/columns`, { title });
      addColumn(res.data.data.column);
      setNewColumnTitle('');
      setIsAddingColumn(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add column');
    }
  };

  const handleRenameColumn = async (columnId, title) => {
    try {
      const res = await api.put(`/columns/${columnId}`, { title });
      updateColumn(res.data.data.column);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to rename column');
    }
  };

  const handleDeleteColumn = async (columnId) => {
    if (!window.confirm('Delete this column and all its tasks?')) return;
    try {
      await api.delete(`/columns/${columnId}`);
      removeColumn(columnId);
      toast.success('Column deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete column');
    }
  };

  // ── Task Handlers ──
  const handleAddTask = async (columnId, title) => {
    try {
      const res = await api.post('/tasks', { title, boardId, columnId });
      addTask(res.data.data.task);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    }
  };

  const handleUpdateTask = async (taskId, data) => {
    try {
      const res = await api.put(`/tasks/${taskId}`, data);
      updateTask(res.data.data.task);
      setSelectedTask(null);
      toast.success('Task updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`);
      removeTask(taskId);
      setSelectedTask(null);
      toast.success('Task deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete task');
    }
  };

  // ── Drag and Drop Handlers ──
  const handleDragStart = useCallback((event) => {
    const { active } = event;
    const task = tasks.find((t) => t._id === active.id);
    if (task) setActiveTask(task);
  }, [tasks]);

  const handleDragEnd = useCallback(async (event) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const draggedTask = tasks.find((t) => t._id === active.id);
    if (!draggedTask) return;

    const sourceColumnId = draggedTask.columnId.toString();
    let targetColumnId = null;
    let newPosition = 0;

    // Check if dropped over a column directly or over another task
    const overColumn = columns.find((c) => c._id === over.id);
    if (overColumn) {
      targetColumnId = overColumn._id;
      const colTasks = getColumnTasks(targetColumnId);
      newPosition = colTasks.length;
    } else {
      const overTask = tasks.find((t) => t._id === over.id);
      if (!overTask) return;
      targetColumnId = overTask.columnId.toString();
      const colTasks = getColumnTasks(targetColumnId);
      const overIndex = colTasks.findIndex((t) => t._id === overTask._id);
      newPosition = overIndex >= 0 ? overIndex : colTasks.length;
    }

    if (sourceColumnId === targetColumnId && draggedTask.position === newPosition) {
      return;
    }

    // Optimistic update
    moveTaskLocally({
      taskId: draggedTask._id,
      sourceColumnId,
      targetColumnId,
      newPosition,
    });

    try {
      await api.patch(`/tasks/${draggedTask._id}/move`, {
        targetColumnId,
        newPosition,
        sourceColumnId,
        oldPosition: draggedTask.position,
      });
    } catch (err) {
      toast.error('Failed to move task, syncing board...');
      fetchBoard(boardId);
    }
  }, [tasks, columns, getColumnTasks, moveTaskLocally, fetchBoard, boardId]);

  if (isLoading) {
    return (
      <div className="p-6 h-full flex flex-col gap-6">
        <div className="h-12 w-64 rounded-xl skeleton" />
        <div className="flex gap-4 overflow-x-auto flex-1">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="w-80 flex-shrink-0 rounded-2xl skeleton h-96" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !currentBoard) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-dark-900 dark:text-white mb-2">
          {error || 'Board not found'}
        </h2>
        <button onClick={() => navigate('/boards')} className="btn-primary mt-4">
          Back to Boards
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Reconnection Banner */}
      {!socketConnected && (
        <div className="bg-amber-500 text-white text-xs font-medium px-4 py-1.5 text-center flex items-center justify-center gap-2">
          <span className="w-2 h-2 bg-white rounded-full animate-ping" />
          Real-time connection lost. Reconnecting...
        </div>
      )}

      {/* Board Header */}
      <header className="px-6 py-4 bg-white dark:bg-dark-900 border-b border-dark-100 dark:border-dark-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-4 h-4 rounded-full flex-shrink-0"
            style={{ backgroundColor: currentBoard.coverColor || '#6366f1' }}
          />
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-dark-900 dark:text-white truncate">
              {currentBoard.title}
            </h1>
            {currentBoard.description && (
              <p className="text-xs text-dark-400 truncate">{currentBoard.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <OnlineUsers users={onlineUsers} />
          <button
            onClick={() => setShowShareModal(true)}
            className="btn-primary text-xs sm:text-sm"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            Share
          </button>
        </div>
      </header>

      {/* Kanban Canvas */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-6">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex items-start gap-5 h-full">
            {columns.map((column) => (
              <KanbanColumn
                key={column._id}
                column={column}
                tasks={getColumnTasks(column._id)}
                onAddTask={handleAddTask}
                onTaskClick={setSelectedTask}
                onRenameColumn={handleRenameColumn}
                onDeleteColumn={handleDeleteColumn}
              />
            ))}

            {/* Add Column */}
            <div className="flex-shrink-0 w-80">
              {isAddingColumn ? (
                <form
                  onSubmit={handleAddColumn}
                  className="bg-white dark:bg-dark-900 rounded-2xl p-4 border border-dark-200 dark:border-dark-700 space-y-3"
                >
                  <input
                    type="text"
                    value={newColumnTitle}
                    onChange={(e) => setNewColumnTitle(e.target.value)}
                    placeholder="Column title..."
                    autoFocus
                    className="input-field"
                  />
                  <div className="flex items-center gap-2">
                    <button type="submit" className="btn-primary text-xs">
                      Add Column
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingColumn(false);
                        setNewColumnTitle('');
                      }}
                      className="btn-ghost text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => setIsAddingColumn(true)}
                  className="w-full py-3.5 px-4 rounded-2xl border-2 border-dashed border-dark-200 dark:border-dark-800 text-sm font-medium text-dark-500 dark:text-dark-400 hover:border-primary-400 hover:text-primary-500 transition-colors flex items-center justify-center gap-2"
                >
                  + Add Column
                </button>
              )}
            </div>
          </div>

          <DragOverlay>
            {activeTask ? <TaskCard task={activeTask} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Task Details Modal */}
      {selectedTask && (
        <TaskModal
          task={selectedTask}
          boardMembers={boardMembers}
          onClose={() => setSelectedTask(null)}
          onSave={handleUpdateTask}
          onDelete={handleDeleteTask}
        />
      )}

      {/* Share Board Modal */}
      {showShareModal && (
        <ShareBoardModal
          board={currentBoard}
          onClose={() => setShowShareModal(false)}
          onMemberAdded={() => fetchBoard(boardId)}
        />
      )}
    </div>
  );
}
