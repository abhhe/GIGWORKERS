import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  Eye,
  FileText,
  Flame,
  Hammer,
  HardHat,
  Layers,
  Paintbrush,
  Search,
  Wrench,
  Zap,
} from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { CustomerLayout } from '../../components/CustomerLayout';
import { WorkerCard } from '../../components/WorkerCard';
import { CustomerDashboardData } from '../../types';

const BROWSE_CATEGORIES = [
  { name: 'Plumber', icon: Wrench, bg: 'bg-blue-50', color: 'text-blue-600' },
  { name: 'Electrician', icon: Zap, bg: 'bg-amber-50', color: 'text-amber-600' },
  { name: 'Carpenter', icon: Hammer, bg: 'bg-orange-50', color: 'text-orange-600' },
  { name: 'Painter', icon: Paintbrush, bg: 'bg-purple-50', color: 'text-purple-600' },
  { name: 'Mason', icon: HardHat, bg: 'bg-emerald-50', color: 'text-emerald-600' },
  { name: 'Welder', icon: Flame, bg: 'bg-rose-50', color: 'text-rose-600' },
  { name: 'Tile Installer', icon: Layers, bg: 'bg-cyan-50', color: 'text-cyan-600' },
  { name: 'Furniture Craftsman', icon: Briefcase, bg: 'bg-indigo-50', color: 'text-indigo-600' },
];

export function CustomerDashboardPage() {
  const [data, setData] = useState<CustomerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<CustomerDashboardData>('/api/v1/customers/me/dashboard')
      .then(setData)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <CustomerLayout
      title={data ? `Welcome, ${data.fullName}` : 'Customer Dashboard'}
      subtitle={data?.customerCity ? `Location: ${data.customerCity}` : undefined}
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            to="/customer/jobs/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
          >
            Post a Job
          </Link>
          <Link
            to="/workers"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            <Search className="w-4 h-4" />
            Find Workers
          </Link>
        </div>
      }
    >
      {loading && <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
          {error}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-indigo-700 text-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                Customer &amp; Contractor Hub
              </div>
              <h2 className="text-xl font-bold mt-1">
                Welcome back, {data.fullName}
              </h2>
              <p className="text-sm text-indigo-100 mt-0.5">
                Discover skilled workers, post job requirements, and manage hirings in one place.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                to="/customer/jobs/new"
                className="px-4 py-2 rounded-xl bg-white text-indigo-700 text-xs font-semibold hover:bg-indigo-50"
              >
                Post a Job
              </Link>
              <Link
                to="/workers"
                className="px-4 py-2 rounded-xl bg-white/15 text-white border border-white/25 text-xs font-semibold hover:bg-white/25"
              >
                Find Workers
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </span>
              <div>
                <div className="text-xs font-medium text-slate-500">Total Jobs Posted</div>
                <div className="text-2xl font-bold text-slate-900">{data.stats.totalJobsPosted}</div>
              </div>
            </div>
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </span>
              <div>
                <div className="text-xs font-medium text-slate-500">Active Requirements</div>
                <div className="text-2xl font-bold text-slate-900">{data.stats.activeJobs}</div>
              </div>
            </div>
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </span>
              <div>
                <div className="text-xs font-medium text-slate-500">Applications</div>
                <div className="text-2xl font-bold text-slate-900">{data.stats.receivedApplications}</div>
              </div>
            </div>
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Bookmark className="w-5 h-5" />
              </span>
              <div>
                <div className="text-xs font-medium text-slate-500">Shortlisted</div>
                <div className="text-2xl font-bold text-slate-900">{data.stats.shortlistedWorkers}</div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Browse by Category</h2>
                <p className="text-xs text-slate-500">Find professionals by their expertise</p>
              </div>
              <Link
                to="/workers"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
              >
                Browse All Workers <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {BROWSE_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.name}
                    to={`/workers?profession=${encodeURIComponent(cat.name)}`}
                    className="bg-white border border-slate-200/90 rounded-2xl p-4 text-center hover:border-blue-300 hover:shadow-sm transition-all flex flex-col items-center gap-2"
                  >
                    <span className={`w-10 h-10 rounded-xl ${cat.bg} ${cat.color} flex items-center justify-center`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="text-sm font-semibold text-slate-900">{cat.name}</div>
                    <div className="text-[11px] text-slate-500">Available now</div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <Eye className="w-4 h-4 text-indigo-600" />
                Recently Viewed Workers
              </h2>
              {data.recentlyViewedWorkers.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 bg-slate-50 rounded-lg text-center">
                  You haven&apos;t viewed any worker profiles yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {data.recentlyViewedWorkers.map((w) => (
                    <Link
                      key={w.workerCode}
                      to={`/w/${w.workerCode}`}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-indigo-50/50 text-sm"
                    >
                      <div>
                        <div className="font-medium text-slate-900">{w.fullName}</div>
                        <div className="text-xs text-slate-500">
                          {w.profession} • {w.city}
                        </div>
                      </div>
                      <span className="text-xs font-mono text-indigo-600">{w.workerCode}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="font-semibold text-slate-900 mb-3">Recent Activities</h2>
              {data.recentActivities.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 bg-slate-50 rounded-lg text-center">
                  No enquiries or job activity yet. Start by finding a worker.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {data.recentActivities.map((act, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-50 text-sm"
                    >
                      <span className="text-slate-800">{act.title}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                        {act.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-900">Recommended Workers</h2>
              <Link to="/workers" className="text-sm text-indigo-600 font-medium hover:underline">
                View All Workers
              </Link>
            </div>
            {data.recommendedWorkers.length === 0 ? (
              <p className="text-sm text-slate-500">No public worker profiles available yet.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {data.recommendedWorkers.map((w) => (
                  <WorkerCard key={w.workerCode} worker={w} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </CustomerLayout>
  );
}
