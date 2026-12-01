import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import TaskCard from './TaskCard';

export default function KanbanColumn({
  column,
  tasks,
  onAddTask,
  onTaskClick,
  onRenameColumn,
  onDeleteColumn,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(column.title);
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const { setNodeRef, isOver } = useDroppable({
    id: column._id,
    data: { type: 'column', column },
  });

  const handleRenameSubmit = (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed && trimmed !== column.title) {
      onRenameColumn(column._id, trimmed);
    } else {
      setTitle(column.title);
    }
    setIsEditing(false);
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    await onAddTask(column._id, trimmed);
    setNewTaskTitle('');
    setIsAddingTask(false);
  };

  return (
    <div className="flex-shrink-0 w-80 flex flex-col max-h-full bg-dark-100/70 dark:bg-dark-900/70 rounded-2xl border border-dark-200/70 dark:border-dark-800">
      {/* Column Header */}
      <div className="p-3.5 flex items-center justify-between gap-2 border-b border-dark-200/50 dark:border-dark-800">
        {isEditing ? (
          <form onSubmit={handleRenameSubmit} className="flex-1">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleRenameSubmit}
              autoFocus
              className="input-field py-1 px-2 text-sm font-semibold"
            />
          </form>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: column.color || '#6366f1' }}
            />
            <h3
              onDoubleClick={() => setIsEditing(true)}
              className="font-semibold text-sm text-dark-800 dark:text-dark-100 truncate cursor-pointer"
              title="Double-click to rename"
            >
              {column.title}
            </h3>
            <span className="text-xs font-medium bg-dark-200/80 dark:bg-dark-800 text-dark-600 dark:text-dark-400 px-2 py-0.5 rounded-full">
              {tasks.length}
            </span>
          </div>
        )}

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsEditing(true)}
            className="p-1.5 rounded-lg text-dark-400 hover:text-dark-700 dark:hover:text-dark-200 hover:bg-dark-200/50 dark:hover:bg-dark-800 transition-colors"
            title="Rename column"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </button>
          <button
            onClick={() => onDeleteColumn(column._id)}
            className="p-1.5 rounded-lg text-dark-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            title="Delete column"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Droppable Task List */}
      <div
        ref={setNodeRef}
        className={`flex-1 overflow-y-auto p-2.5 space-y-2.5 min-h-[120px] transition-colors rounded-b-xl ${
          isOver ? 'bg-primary-50/60 dark:bg-primary-900/10' : ''
        }`}
      >
        <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task._id} task={task} onClick={onTaskClick} />
          ))}
        </SortableContext>

        {tasks.length === 0 && !isAddingTask && (
          <div className="h-24 border-2 border-dashed border-dark-200 dark:border-dark-800 rounded-xl flex items-center justify-center text-xs text-dark-400">
            Drop tasks here
          </div>
        )}
      </div>

      {/* Add Task Footer */}
      <div className="p-2.5 pt-0">
        {isAddingTask ? (
          <form onSubmit={handleQuickAdd} className="space-y-2 bg-white dark:bg-dark-800 p-2.5 rounded-xl border border-dark-200 dark:border-dark-700 shadow-sm">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Enter task title..."
              autoFocus
              className="input-field py-1.5 text-sm"
            />
            <div className="flex items-center gap-2">
              <button type="submit" className="btn-primary py-1.5 px-3 text-xs">
                Add Task
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAddingTask(false);
                  setNewTaskTitle('');
                }}
                className="btn-ghost py-1.5 px-2.5 text-xs"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setIsAddingTask(true)}
            className="w-full flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-dark-500 dark:text-dark-400 hover:text-dark-800 dark:hover:text-white hover:bg-dark-200/60 dark:hover:bg-dark-800 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Task
          </button>
        )}
      </div>
    </div>
  );
}
