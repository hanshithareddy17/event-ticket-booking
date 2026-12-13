import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const linkClass = (path) =>
    `text-sm font-medium transition-colors ${
      location.pathname === path
        ? 'text-slate-900 border-b-2 border-slate-900 pb-0.5'
        : 'text-slate-500 hover:text-slate-900'
    }`;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="text-lg font-semibold tracking-tight text-slate-900">
          SeatPass
        </Link>

        {isAuthenticated ? (
          <nav className="flex items-center gap-6">
            <Link to="/" className={linkClass('/')}>
              Events
            </Link>
            <Link to="/bookings" className={linkClass('/bookings')}>
              My Bookings
            </Link>
            <Link to="/bookings" className={linkClass('/bookings')}>
  My Bookings
</Link>
<Link to="/payments" className={linkClass('/payments')}>
  Payments
</Link>
            {isAdmin && (
              <Link to="/admin" className={linkClass('/admin')}>
                Admin
              </Link>
            )}

            <div className="h-4 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 hidden sm:inline">
                {user.name} {isAdmin && <span className="ml-1 px-1.5 py-0.5 bg-slate-900 text-white rounded text-[10px] uppercase">Admin</span>}
              </span>
              <button
                onClick={handleLogout}
                className="text-sm font-medium text-slate-600 hover:text-red-600 cursor-pointer"
              >
                Log out
              </button>
            </div>
          </nav>
        ) : (
          <nav className="flex items-center gap-4">
            <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900">
              Log in
            </Link>
            <Link
              to="/register"
              className="text-sm font-medium bg-slate-900 text-white px-3.5 py-1.5 rounded-lg hover:bg-slate-800"
            >
              Sign up
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}