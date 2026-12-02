import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  FiCheckCircle,
  FiDatabase,
  FiLogOut,
  FiMenu,
  FiRefreshCw,
  FiUser,
  FiX,
} from 'react-icons/fi';
import Logo from '../common/Logo';
import LanguageSwitch from '../common/LanguageSwitch';
import { SIDEBAR_NAV_ITEMS } from '../../constants/navigation';
import { fetchHealthStatus } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function DashboardLayout({ title, subtitle, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [health, setHealth] = useState({ status: 'checking', db: 'checking' });
  const [lang, setLang] = useState(() => localStorage.getItem('agrismart_lang') || 'en');
  const [loggingOut, setLoggingOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const checkBackendHealth = async () => {
    setHealth({ status: 'checking', db: 'checking' });
    try {
      const data = await fetchHealthStatus();
      setHealth({
        status: data.success ? 'online' : 'degraded',
        db: data.database?.state || 'unknown',
      });
    } catch {
      setHealth({ status: 'offline', db: 'disconnected' });
    }
  };

  useEffect(() => {
    checkBackendHealth();
  }, []);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login');
    } finally {
      setLoggingOut(false);
    }
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between overflow-y-auto">
      <div>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <Logo to="/dashboard" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-4 space-y-1 px-3">
          {SIDEBAR_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-agri-primary text-white shadow-sm'
                      : 'text-slate-600 hover:bg-agri-secondary/60 hover:text-agri-primary'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-400'}`}
                      />
                      <span>{lang === 'hi' ? item.labelHi : item.label}</span>
                    </span>
                    {!item.ready && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {item.phase}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="m-3 rounded-2xl border border-emerald-100 bg-agri-secondary/50 p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-agri-primary text-white">
            <FiUser className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900">
              {user?.name || 'Farmer Account'}
            </p>
            <p className="truncate text-[11px] text-slate-600">
              {user?.village ? `${user.village}, ${user.district}` : user?.email}
            </p>
          </div>
        </div>

        <div className="mt-3 flex gap-2">
          <Link
            to="/profile"
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-white px-2.5 py-2 text-xs font-semibold text-agri-primary shadow-xs transition hover:bg-emerald-50"
          >
            Profile
          </Link>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-rose-200 bg-white px-2.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
          >
            <FiLogOut className="h-3.5 w-3.5" />
            {loggingOut ? '...' : 'Logout'}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-agri-bg text-slate-800">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-slate-200/80 bg-white lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white shadow-xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 lg:hidden"
                aria-label="Open navigation menu"
              >
                <FiMenu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={checkBackendHealth}
                title="Refresh API & MongoDB health check"
                className={`hidden items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold md:inline-flex ${
                  health.status === 'online'
                    ? 'border-emerald-200 bg-emerald-50 text-agri-primary'
                    : health.status === 'checking'
                    ? 'border-slate-200 bg-slate-50 text-slate-600'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {health.status === 'checking' ? (
                  <FiRefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : health.status === 'online' ? (
                  <FiCheckCircle className="h-3.5 w-3.5" />
                ) : (
                  <FiDatabase className="h-3.5 w-3.5" />
                )}
                <span>
                  API: {health.status} | DB: {health.db}
                </span>
              </button>

              <LanguageSwitch onChange={setLang} />

              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              >
                <FiLogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{loggingOut ? 'Signing out...' : 'Logout'}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6 lg:px-8 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-slate-200 bg-white py-2 lg:hidden">
        {[
          SIDEBAR_NAV_ITEMS[0],
          SIDEBAR_NAV_ITEMS[1],
          SIDEBAR_NAV_ITEMS[2],
          SIDEBAR_NAV_ITEMS[5],
          SIDEBAR_NAV_ITEMS[10],
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold ${
                  isActive ? 'text-agri-primary' : 'text-slate-500'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span className="max-w-[60px] truncate">{item.label.split(' ')[0]}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
