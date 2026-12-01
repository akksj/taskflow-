import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format } from 'date-fns';

const priorityClasses = {
  urgent: 'priority-urgent',
  high: 'priority-high',
  medium: 'priority-medium',
  low: 'priority-low',
};

export default function TaskCard({ task, onClick, isOverlay = false }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task._id,
    data: { type: 'task', task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={isOverlay ? undefined : style}
      {...(isOverlay ? {} : attributes)}
      {...(isOverlay ? {} : listeners)}
      onClick={() => onClick?.(task)}
      className={`group bg-white dark:bg-dark-800 rounded-xl p-3.5 border transition-all cursor-grab active:cursor-grabbing select-none
        ${isDragging ? 'opacity-40 border-primary-400' : 'border-dark-100 dark:border-dark-700 hover:border-primary-300 dark:hover:border-primary-600 shadow-card hover:shadow-card-hover'}
        ${isOverlay ? 'shadow-2xl rotate-2 border-primary-500 ring-2 ring-primary-500/30' : ''}`}
    >
      {/* Labels */}
      {task.labels?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {task.labels.map((label, i) => (
            <span
              key={i}
              className="px-2 py-0.5 rounded-md text-[11px] font-medium text-white"
              style={{ backgroundColor: label.color || '#6366f1' }}
            >
              {label.text}
            </span>
          ))}
        </div>
      )}

      {/* Title */}
      <h4 className="text-sm font-medium text-dark-900 dark:text-white leading-snug mb-1.5 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
        {task.title}
      </h4>

      {/* Description preview */}
      {task.description && (
        <p className="text-xs text-dark-500 dark:text-dark-400 line-clamp-2 mb-3">
          {task.description}
        </p>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-dark-50 dark:border-dark-700/60">
        <div className="flex items-center gap-2">
          <span className={priorityClasses[task.priority] || 'priority-medium'}>
            {task.priority || 'medium'}
          </span>

          {task.dueDate && (
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                isOverdue ? 'text-red-500' : 'text-dark-400 dark:text-dark-400'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {format(new Date(task.dueDate), 'MMM d')}
            </span>
          )}
        </div>

        {/* Assignees */}
        {task.assignedTo?.length > 0 && (
          <div className="flex -space-x-1.5">
            {task.assignedTo.slice(0, 3).map((member) => (
              <img
                key={member._id}
                src={member.avatar}
                alt={member.name}
                title={member.name}
                className="w-6 h-6 rounded-full object-cover ring-2 ring-white dark:ring-dark-800"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
