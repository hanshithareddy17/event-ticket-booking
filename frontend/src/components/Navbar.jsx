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

  const navItems = [
    { path: '/', label: 'Explore Events' },
    { path: '/bookings', label: 'My Bookings' },
    { path: '/payments', label: 'Payments' },
    ...(isAdmin ? [{ path: '/admin', label: 'Admin Console' }] : []),
  ];

  const isActive = (path) =>
    path === '/'
      ? location.pathname === '/' || location.pathname.startsWith('/checkout')
      : location.pathname === path;

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U';

  return (
    <header className="no-print bg-white/85 backdrop-blur-md border-b border-stone-200/80 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-stone-900 text-white flex items-center justify-center shadow-xs group-hover:bg-indigo-600 transition-colors">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
              <path d="M13 5v2M13 17v2M13 11v2" />
            </svg>
          </div>
          <span className="text-lg font-bold tracking-tight text-stone-900">SeatPass</span>
        </Link>

        {isAuthenticated ? (
          <>
            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1 bg-stone-100/80 p-1 rounded-xl border border-stone-200/60">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    isActive(item.path)
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* User Profile & Logout */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold text-xs flex items-center justify-center">
                  {initials}
                </div>
                <div className="hidden sm:block leading-tight">
                  <p className="text-xs font-semibold text-stone-900 flex items-center gap-1.5">
                    {user.name}
                    {isAdmin && (
                      <span className="px-1.5 py-0.5 bg-indigo-600 text-white rounded text-[9px] font-bold tracking-wider uppercase">
                        Admin
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-stone-400">{user.email}</p>
                </div>
              </div>

              <div className="h-4 w-px bg-stone-200" />

              <button
                onClick={handleLogout}
                className="text-xs font-semibold text-stone-500 hover:text-rose-600 transition-colors cursor-pointer"
              >
                Log out
              </button>
            </div>
          </>
        ) : (
          <nav className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-medium text-stone-600 hover:text-stone-900 px-3 py-1.5"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="text-sm font-semibold bg-stone-900 text-white px-4 py-2 rounded-xl hover:bg-indigo-600 transition-colors shadow-xs"
            >
              Create account
            </Link>
          </nav>
        )}
      </div>

      {/* Mobile Navigation Strip */}
      {isAuthenticated && (
        <nav className="md:hidden flex items-center gap-1 px-4 py-2 border-t border-stone-100 overflow-x-auto bg-white">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                isActive(item.path)
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}