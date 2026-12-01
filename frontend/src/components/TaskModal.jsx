import { useState, useEffect } from 'react';

const LABEL_COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6', '#8b5cf6'];

export default function TaskModal({ task, boardMembers = [], onClose, onSave, onDelete }) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [priority, setPriority] = useState(task?.priority || 'medium');
  const [dueDate, setDueDate] = useState(
    task?.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''
  );
  const [assignedTo, setAssignedTo] = useState(
    task?.assignedTo?.map((u) => u._id || u) || []
  );
  const [labels, setLabels] = useState(task?.labels || []);
  const [newLabelText, setNewLabelText] = useState('');
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const toggleAssignee = (userId) => {
    setAssignedTo((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const addLabel = () => {
    const text = newLabelText.trim();
    if (!text) return;
    setLabels((prev) => [...prev, { text, color: newLabelColor }]);
    setNewLabelText('');
  };

  const removeLabel = (index) => {
    setLabels((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    await onSave(task._id, {
      title: title.trim(),
      description,
      priority,
      dueDate: dueDate || null,
      assignedTo,
      labels,
    });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div
        className="bg-white dark:bg-dark-900 rounded-2xl border border-dark-200 dark:border-dark-700 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-modal animate-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-100 dark:border-dark-800">
          <h2 className="text-lg font-bold text-dark-900 dark:text-white">Task Details</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-dark-400 hover:text-dark-700 dark:hover:text-white hover:bg-dark-100 dark:hover:bg-dark-800"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-500 dark:text-dark-400 mb-1.5">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="input-field font-medium"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-500 dark:text-dark-400 mb-1.5">
              Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add detailed notes, acceptance criteria, or links..."
              className="input-field resize-none"
            />
          </div>

          {/* Priority & Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-dark-500 dark:text-dark-400 mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="input-field"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-dark-500 dark:text-dark-400 mb-1.5">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          {/* Assignees */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-500 dark:text-dark-400 mb-2">
              Assignees
            </label>
            <div className="flex flex-wrap gap-2">
              {boardMembers.map((member) => {
                const selected = assignedTo.includes(member._id);
                return (
                  <button
                    key={member._id}
                    type="button"
                    onClick={() => toggleAssignee(member._id)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      selected
                        ? 'bg-primary-50 dark:bg-primary-900/30 border-primary-500 text-primary-700 dark:text-primary-300'
                        : 'bg-dark-50 dark:bg-dark-800 border-dark-200 dark:border-dark-700 text-dark-600 dark:text-dark-300'
                    }`}
                  >
                    <img src={member.avatar} alt={member.name} className="w-4 h-4 rounded-full" />
                    {member.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Labels */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-500 dark:text-dark-400 mb-2">
              Labels
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {labels.map((lbl, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-white"
                  style={{ backgroundColor: lbl.color }}
                >
                  {lbl.text}
                  <button
                    type="button"
                    onClick={() => removeLabel(idx)}
                    className="hover:opacity-75"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newLabelText}
                onChange={(e) => setNewLabelText(e.target.value)}
                placeholder="New label..."
                className="input-field py-1.5 flex-1"
              />
              <div className="flex items-center gap-1">
                {LABEL_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewLabelColor(c)}
                    className={`w-5 h-5 rounded-full transition-transform ${
                      newLabelColor === c ? 'scale-125 ring-2 ring-offset-1 ring-dark-400' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <button type="button" onClick={addLabel} className="btn-secondary py-1.5 px-3 text-xs">
                Add
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-dark-100 dark:border-dark-800">
            <button
              type="button"
              onClick={() => onDelete(task._id)}
              className="btn-danger text-xs"
            >
              Delete Task
            </button>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
