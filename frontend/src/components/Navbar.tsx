import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Briefcase, HelpCircle, LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export function Navbar() {
  const { user, workerProfile, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const navLinkClass = (path: string, startsWith = false) => {
    const active = startsWith
      ? location.pathname.startsWith(path)
      : location.pathname === path;
    return `whitespace-nowrap px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      active
        ? 'bg-indigo-50 text-indigo-700 font-semibold'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
    }`;
  };

  return (
    <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 min-w-0">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-bold text-slate-900 text-lg whitespace-nowrap shrink-0"
          >
            <span className="bg-indigo-600 text-white p-1.5 rounded-xl shadow-xs">
              <Briefcase className="w-5 h-5" />
            </span>
            <span className="tracking-tight">KAAM-SETU</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {user?.role !== 'WORKER' && (
              <Link to="/workers" className={navLinkClass('/workers')}>
                {t('findWorkers')}
              </Link>
            )}
            {user?.role !== 'CUSTOMER' && (
              <Link to="/jobs" className={navLinkClass('/jobs', true)}>
                {t('findJobs')}
              </Link>
            )}

            {user?.role === 'WORKER' && (
              <>
                <Link to="/worker/dashboard" className={navLinkClass('/worker/dashboard')}>
                  {t('workerStudio')}
                </Link>
                <Link to="/worker/portfolio" className={navLinkClass('/worker/portfolio', true)}>
                  My Portfolio
                </Link>
                {workerProfile && (
                  <Link
                    to={`/w/${workerProfile.workerCode}`}
                    className={navLinkClass(`/w/${workerProfile.workerCode}`)}
                    title={`Public ID: ${workerProfile.workerCode}`}
                  >
                    Public ID
                  </Link>
                )}
              </>
            )}

            {user?.role === 'CUSTOMER' && (
              <>
                <Link to="/customer/dashboard" className={navLinkClass('/customer/dashboard')}>
                  {t('customerHub')}
                </Link>
                <Link to="/customer/jobs" className={navLinkClass('/customer/jobs', true)}>
                  My Jobs
                </Link>
                <Link to="/customer/shortlist" className={navLinkClass('/customer/shortlist')}>
                  Shortlist
                </Link>
              </>
            )}

            {user?.role === 'ADMIN' && (
              <Link to="/admin" className={navLinkClass('/admin', true)}>
                Admin Console
              </Link>
            )}
          </nav>
        </div>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'hi' : lang === 'hi' ? 'te' : 'en')}
            className="whitespace-nowrap px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Switch Language (English / हिन्दी / తెలుగు)"
            aria-label="Switch Language"
          >
            {lang === 'en' ? 'EN' : lang === 'hi' ? 'हिन्दी' : 'తెలుగు'}
          </button>

          {user && (
            <>
              {(user.role === 'WORKER' || user.role === 'CUSTOMER') && (
                <Link
                  to="/complaints"
                  className={navLinkClass('/complaints')}
                  title="Support & Complaints"
                  aria-label="Support and Complaints"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4" />
                    <span>Support</span>
                  </span>
                </Link>
              )}
              <Link
                to="/notifications"
                className={`p-2 rounded-lg transition-colors ${
                  location.pathname === '/notifications'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
                title={t('notifications')}
                aria-label={t('notifications')}
              >
                <Bell className="w-4 h-4" />
              </Link>
            </>
          )}

          {!user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <Link
                to="/login"
                className="whitespace-nowrap px-3 py-1.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {t('login')}
              </Link>
              <Link
                to="/register"
                className="whitespace-nowrap px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 shadow-xs"
              >
                {t('register')}
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2 pl-2.5 ml-1 border-l border-slate-200">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-700"
                title={user.fullName}
              >
                <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="max-w-[130px] truncate">{user.fullName}</span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>{t('logout')}</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex lg:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'hi' : lang === 'hi' ? 'te' : 'en')}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
            aria-label="Switch Language"
          >
            {lang === 'en' ? 'EN' : lang === 'hi' ? 'हिन्दी' : 'తెలుగు'}
          </button>
          <button
            type="button"
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 text-sm">
          {user?.role !== 'WORKER' && (
            <Link
              to="/workers"
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-50"
            >
              {t('findWorkers')}
            </Link>
          )}
          {user?.role !== 'CUSTOMER' && (
            <Link
              to="/jobs"
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-slate-700 font-medium hover:bg-slate-50"
            >
              {t('findJobs')}
            </Link>
          )}
          {user?.role === 'WORKER' && (
            <>
              <Link
                to="/worker/dashboard"
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                {t('workerStudio')}
              </Link>
              <Link
                to="/worker/portfolio"
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                My Portfolio
              </Link>
              {workerProfile && (
                <Link
                  to={`/w/${workerProfile.workerCode}`}
                  onClick={() => setMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  Public ID ({workerProfile.workerCode})
                </Link>
              )}
            </>
          )}
          {user?.role === 'CUSTOMER' && (
            <>
              <Link
                to="/customer/dashboard"
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                {t('customerHub')}
              </Link>
              <Link
                to="/customer/jobs"
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                My Jobs
              </Link>
              <Link
                to="/customer/shortlist"
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                Shortlisted Workers
              </Link>
            </>
          )}
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin"
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-indigo-700 font-medium hover:bg-indigo-50"
            >
              Admin Console
            </Link>
          )}
          {user && (
            <>
              <Link
                to="/notifications"
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                {t('notifications')}
              </Link>
              {(user.role === 'WORKER' || user.role === 'CUSTOMER') && (
                <Link
                  to="/complaints"
                  onClick={() => setMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  Support &amp; Complaints
                </Link>
              )}
            </>
          )}

          {!user ? (
            <div className="flex gap-2 pt-3 border-t border-slate-100">
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="flex-1 text-center py-2 border border-slate-300 rounded-lg font-medium"
              >
                {t('login')}
              </Link>
              <Link
                to="/register"
                onClick={() => setMenuOpen(false)}
                className="flex-1 text-center py-2 bg-indigo-600 text-white rounded-lg font-medium"
              >
                {t('register')}
              </Link>
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 rounded-lg text-rose-600 font-medium hover:bg-rose-50"
              >
                {t('logout')} ({user.fullName})
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
