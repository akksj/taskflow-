import { Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { useAuthStore } from '../store/authStore';
import { connectSocket, disconnectSocket } from '../services/socket';

export default function DashboardLayout() {
  const { token } = useAuthStore();

  useEffect(() => {
    if (token) connectSocket(token);
    return () => disconnectSocket();
  }, [token]);

  return (
    <div className="flex h-screen bg-dark-50 dark:bg-dark-950 overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
