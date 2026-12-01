import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function JoinBoardPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuthStore();
  const [status, setStatus] = useState('joining');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      setStatus('unauthenticated');
      return;
    }

    const join = async () => {
      try {
        const res = await api.post(`/boards/join/${token}`);
        toast.success(res.data.message || 'Joined board!');
        navigate(`/boards/${res.data.data.boardId}`, { replace: true });
      } catch (err) {
        setStatus('error');
        setError(err.response?.data?.message || 'Invalid or expired invite link');
      }
    };

    join();
  }, [token, isAuthenticated, isLoading, navigate]);

  return (
    <div className="min-h-screen bg-dark-950 text-white flex items-center justify-center p-6">
      <div className="bg-dark-900 border border-dark-700 rounded-2xl p-8 max-w-md w-full text-center">
        {status === 'joining' && (
          <>
            <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Joining Board...</h2>
            <p className="text-dark-400 text-sm">Verifying your invitation link</p>
          </>
        )}

        {status === 'unauthenticated' && (
          <>
            <h2 className="text-xl font-bold mb-2">Sign in to join board</h2>
            <p className="text-dark-400 text-sm mb-6">
              You need a TaskFlow account to accept this board invitation.
            </p>
            <div className="flex items-center justify-center gap-3">
              <Link to="/login" className="btn-primary">Sign In</Link>
              <Link to="/register" className="btn-secondary !bg-dark-800 !text-white">Register</Link>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <h2 className="text-xl font-bold text-red-400 mb-2">Unable to Join</h2>
            <p className="text-dark-400 text-sm mb-6">{error}</p>
            <Link to="/dashboard" className="btn-primary">Back to Dashboard</Link>
          </>
        )}
      </div>
    </div>
  );
}
