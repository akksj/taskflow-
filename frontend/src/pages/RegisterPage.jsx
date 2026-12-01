import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { register, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    const res = await register(name, email, password);
    if (res.success) {
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } else {
      toast.error(res.message || 'Registration failed');
    }
  };

  return (
    <div className="bg-dark-800/90 backdrop-blur-xl border border-dark-700 rounded-2xl p-8 shadow-2xl">
      <h1 className="text-2xl font-bold text-white mb-1">Create your account</h1>
      <p className="text-dark-400 text-sm mb-6">Start collaborating with your team in seconds</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-dark-300 mb-1.5">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Morgan"
            required
            minLength={2}
            className="input-field !bg-dark-900 !border-dark-600 !text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-dark-300 mb-1.5">Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@company.com"
            required
            className="input-field !bg-dark-900 !border-dark-600 !text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-dark-300 mb-1.5">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min. 6 characters"
            required
            minLength={6}
            className="input-field !bg-dark-900 !border-dark-600 !text-white"
          />
        </div>

        <button type="submit" disabled={isLoading} className="btn-primary w-full py-2.5 text-base">
          {isLoading ? 'Creating account...' : 'Get Started Free'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-dark-400">
        Already have an account?{' '}
        <Link to="/login" className="text-primary-400 hover:text-primary-300 font-medium">
          Sign in
        </Link>
      </p>
    </div>
  );
}
