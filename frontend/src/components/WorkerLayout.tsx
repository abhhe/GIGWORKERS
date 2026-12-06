import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Award,
  Briefcase,
  CreditCard,
  Eye,
  FolderKanban,
  LayoutDashboard,
  Search,
  Settings,
  User,
  UserCog,
} from 'lucide-react';

const navItems = [
  { to: '/worker/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/jobs', label: 'Find Jobs', icon: Search },
  { to: '/worker/applications', label: 'My Applications', icon: Briefcase },
  { to: '/worker/profile', label: 'My Profile', icon: User },
  { to: '/worker/profile/edit', label: 'Edit Profile', icon: UserCog },
  { to: '/worker/skills', label: 'Manage Skills', icon: Award },
  { to: '/worker/assessment', label: 'Skill Quiz', icon: Award },
  { to: '/worker/portfolio', label: 'My Portfolio', icon: FolderKanban },
  { to: '/worker/preview', label: 'Public Preview', icon: Eye },
  { to: '/worker/id-card', label: 'Digital Worker ID', icon: CreditCard },
  { to: '/worker/settings', label: 'Account Settings', icon: Settings },
];

export function WorkerLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const location = useLocation();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="w-full lg:w-64 shrink-0 no-print lg:sticky lg:top-20">
          <nav className="bg-white border border-slate-200/90 rounded-2xl p-2 shadow-xs flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                location.pathname === item.to ||
                (item.to === '/worker/portfolio' &&
                  location.pathname.startsWith('/worker/portfolio'));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-100' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6 no-print">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
              {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
