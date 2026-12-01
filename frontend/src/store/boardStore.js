import { create } from 'zustand';
import api from '../services/api';

export const useBoardStore = create((set, get) => ({
  boards: [],
  currentBoard: null,
  columns: [],
  tasks: [],
  isLoading: false,
  error: null,

  // Fetch all boards
  fetchBoards: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get('/boards');
      set({ boards: res.data.data.boards, isLoading: false });
    } catch (err) {
      set({ error: err.response?.data?.message, isLoading: false });
    }
  },

  // Fetch single board (with columns and tasks)
  fetchBoard: async (boardId) => {
    set({ isLoading: true, currentBoard: null, columns: [], tasks: [] });
    try {
      const res = await api.get(`/boards/${boardId}`);
      const { board, columns, tasks } = res.data.data;
      set({ currentBoard: board, columns, tasks, isLoading: false });
    } catch (err) {
      set({ error: err.response?.data?.message, isLoading: false });
    }
  },

  // Create board
  createBoard: async (data) => {
    try {
      const res = await api.post('/boards', data);
      const { board, columns } = res.data.data;
      set((state) => ({ boards: [board, ...state.boards] }));
      return { success: true, board };
    } catch (err) {
      return { success: false, message: err.response?.data?.message };
    }
  },

  // Update board
  updateBoard: async (boardId, data) => {
    try {
      const res = await api.put(`/boards/${boardId}`, data);
      const updated = res.data.data.board;
      set((state) => ({
        boards: state.boards.map((b) => (b._id === boardId ? updated : b)),
        currentBoard: state.currentBoard?._id === boardId ? updated : state.currentBoard,
      }));
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message };
    }
  },

  // Delete board
  deleteBoard: async (boardId) => {
    try {
      await api.delete(`/boards/${boardId}`);
      set((state) => ({ boards: state.boards.filter((b) => b._id !== boardId) }));
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message };
    }
  },

  // ── Column actions ──

  addColumn: (column) => {
    set((state) => {
      if (state.columns.some((c) => c._id === column._id)) return state;
      return {
        columns: [...state.columns, column].sort((a, b) => a.position - b.position),
      };
    });
  },

  updateColumn: (column) => {
    set((state) => ({
      columns: state.columns.map((c) => (c._id === column._id ? column : c)),
    }));
  },

  removeColumn: (columnId) => {
    set((state) => ({
      columns: state.columns.filter((c) => c._id !== columnId),
      tasks: state.tasks.filter((t) => t.columnId?.toString() !== columnId?.toString()),
    }));
  },

  // ── Task actions ──

  addTask: (task) => {
    set((state) => {
      if (state.tasks.some((t) => t._id === task._id)) return state;
      return { tasks: [...state.tasks, task] };
    });
  },

  updateTask: (task) => {
    set((state) => ({
      tasks: state.tasks.map((t) => (t._id === task._id ? task : t)),
    }));
  },

  removeTask: (taskId) => {
    set((state) => ({ tasks: state.tasks.filter((t) => t._id !== taskId) }));
  },

  // Local drag-and-drop update (optimistic)
  moveTaskLocally: ({ taskId, sourceColumnId, targetColumnId, newPosition }) => {
    set((state) => {
      const tasks = [...state.tasks];
      const taskIndex = tasks.findIndex((t) => t._id === taskId);
      if (taskIndex === -1) return state;

      const task = { ...tasks[taskIndex] };
      const oldPosition = task.position;

      task.columnId = targetColumnId;
      task.position = newPosition;

      // Update positions of other tasks
      const updated = tasks.map((t) => {
        if (t._id === taskId) return task;
        const tCol = t.columnId?.toString();
        if (sourceColumnId === targetColumnId) {
          if (tCol === sourceColumnId) {
            if (newPosition > oldPosition && t.position > oldPosition && t.position <= newPosition) {
              return { ...t, position: t.position - 1 };
            }
            if (newPosition < oldPosition && t.position >= newPosition && t.position < oldPosition) {
              return { ...t, position: t.position + 1 };
            }
          }
        } else {
          if (tCol === sourceColumnId && t.position > oldPosition) {
            return { ...t, position: t.position - 1 };
          }
          if (tCol === targetColumnId && t.position >= newPosition) {
            return { ...t, position: t.position + 1 };
          }
        }
        return t;
      });

      return { tasks: updated };
    });
  },

  // Get tasks for a column, sorted by position
  getColumnTasks: (columnId) => {
    return get()
      .tasks.filter((t) => t.columnId?.toString() === columnId?.toString())
      .sort((a, b) => a.position - b.position);
  },

  clearBoard: () => set({ currentBoard: null, columns: [], tasks: [] }),
}));
