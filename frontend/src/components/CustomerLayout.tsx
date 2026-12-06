import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  Search,
  Settings,
  User,
  UserCog,
} from 'lucide-react';

const navItems = [
  { to: '/customer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/customer/jobs/new', label: 'Post a Job', icon: PlusCircle },
  { to: '/customer/jobs', label: 'My Jobs', icon: Briefcase },
  { to: '/customer/hirings', label: 'My Hirings', icon: CheckCircle2 },
  { to: '/workers', label: 'Find Workers', icon: Search },
  { to: '/customer/shortlist', label: 'Shortlisted Workers', icon: Bookmark },
  { to: '/customer/enquiries', label: 'Enquiries', icon: MessageSquare },
  { to: '/customer/profile', label: 'My Profile', icon: User },
  { to: '/customer/profile/edit', label: 'Edit Profile', icon: UserCog },
  { to: '/customer/settings', label: 'Settings', icon: Settings },
];

export function CustomerLayout({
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
      <div className="flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-60 shrink-0">
          <nav className="bg-white border border-slate-200 rounded-xl p-2 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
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
