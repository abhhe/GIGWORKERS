import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, apiRequest } from '../../api/client';
import { WorkerLayout } from '../../components/WorkerLayout';

interface WorkerAppItem {
  id: string;
  status: string;
  coverNote: string;
  proposedRate: number | null;
  matchScore: number;
  createdAt: string;
  job: {
    id: string;
    title: string;
    tradeCategory: string;
    city: string;
    area: string;
    status: string;
    workStatus: string;
    customer: { fullName: string };
  };
}

export function WorkerApplicationsPage() {
  const [items, setItems] = useState<WorkerAppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    apiRequest<{ items: WorkerAppItem[] }>('/api/v1/workers/me/applications')
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load applications'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleWithdraw = async (id: string) => {
    if (!window.confirm('Withdraw this application?')) return;
    try {
      await apiRequest(`/api/v1/applications/${id}/withdraw`, { method: 'PATCH' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not withdraw');
    }
  };

  return (
    <WorkerLayout
      title="My Job Applications"
      subtitle="Track application statuses and active work."
      actions={
        <Link
          to="/jobs"
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          Find Jobs
        </Link>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>
      ) : items.length === 0 ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-500">
          You have not applied to any jobs yet.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((app) => (
            <div key={app.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-slate-900">{app.job.title}</h2>
                  <p className="text-xs text-indigo-700 font-medium">
                    {app.job.tradeCategory} • {app.job.city} • Customer: {app.job.customer.fullName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                    {app.status}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs">
                    Work: {app.job.workStatus}
                  </span>
                </div>
              </div>
              <p className="text-sm text-slate-600 mt-2">{app.coverNote}</p>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Match Score: {app.matchScore}% • Applied:{' '}
                  {new Date(app.createdAt).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/jobs/${app.job.id}`}
                    className="px-3 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                  >
                    Open Job
                  </Link>
                  {['PENDING', 'SHORTLISTED', 'CONTACTED'].includes(app.status) && (
                    <button
                      onClick={() => handleWithdraw(app.id)}
                      className="px-3 py-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </WorkerLayout>
  );
}
