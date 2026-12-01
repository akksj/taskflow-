import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-dark-950 text-white flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        <div className="text-7xl font-extrabold text-primary-500 mb-4">404</div>
        <h1 className="text-2xl font-bold mb-2">Page not found</h1>
        <p className="text-dark-400 text-sm mb-8">
          The page or board you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link to="/dashboard" className="btn-primary">
            Go to Dashboard
          </Link>
          <Link to="/" className="btn-secondary !bg-dark-800 !text-white hover:!bg-dark-700">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
