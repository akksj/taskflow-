import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function ShareBoardModal({ board, onClose, onMemberAdded }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const inviteUrl = `${window.location.origin}/join/${board.inviteToken}`;

  const copyInviteLink = () => {
    navigator.clipboard.writeText(inviteUrl);
    toast.success('Invite link copied to clipboard!');
  };

  const handleInviteByEmail = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await api.post(`/boards/${board._id}/members`, { email: email.trim() });
      onMemberAdded?.(res.data.data.board);
      toast.success('Member added to board');
      setEmail('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-dark-900 rounded-2xl border border-dark-200 dark:border-dark-700 w-full max-w-md shadow-modal animate-slide-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-100 dark:border-dark-800">
          <h2 className="text-lg font-bold text-dark-900 dark:text-white">Share Board</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-dark-400 hover:text-dark-700 dark:hover:text-white"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Shareable Link */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-500 dark:text-dark-400 mb-2">
              Shareable Invite Link
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                className="input-field text-xs bg-dark-50 dark:bg-dark-800"
              />
              <button onClick={copyInviteLink} className="btn-primary whitespace-nowrap">
                Copy Link
              </button>
            </div>
          </div>

          {/* Invite by Email */}
          <form onSubmit={handleInviteByEmail}>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-500 dark:text-dark-400 mb-2">
              Invite by Email
            </label>
            <div className="flex items-center gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teammate@example.com"
                required
                className="input-field"
              />
              <button type="submit" disabled={loading} className="btn-secondary whitespace-nowrap">
                {loading ? 'Adding...' : 'Invite'}
              </button>
            </div>
          </form>

          {/* Current Members */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-500 dark:text-dark-400 mb-2">
              Board Members
            </label>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {board.owner && (
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2.5">
                    <img src={board.owner.avatar} alt={board.owner.name} className="w-7 h-7 rounded-full" />
                    <div>
                      <p className="font-medium text-dark-900 dark:text-white">{board.owner.name}</p>
                      <p className="text-xs text-dark-400">{board.owner.email}</p>
                    </div>
                  </div>
                  <span className="badge bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400">
                    Owner
                  </span>
                </div>
              )}
              {board.members?.map((m) => (
                <div key={m.user._id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2.5">
                    <img src={m.user.avatar} alt={m.user.name} className="w-7 h-7 rounded-full" />
                    <div>
                      <p className="font-medium text-dark-900 dark:text-white">{m.user.name}</p>
                      <p className="text-xs text-dark-400">{m.user.email}</p>
                    </div>
                  </div>
                  <span className="badge bg-dark-100 text-dark-600 dark:bg-dark-800 dark:text-dark-400">
                    Member
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
