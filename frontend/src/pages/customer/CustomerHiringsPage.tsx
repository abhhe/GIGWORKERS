import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, apiRequest } from '../../api/client';
import { CustomerLayout } from '../../components/CustomerLayout';

interface HiringItem {
  id: string;
  status: string;
  agreedRate: number | null;
  assignedAt: string;
  job: {
    id: string;
    title: string;
    tradeCategory: string;
    city: string;
    workStatus: string;
  };
  worker: {
    workerCode: string;
    fullName: string;
    profession: string;
    city: string;
  };
}

export function CustomerHiringsPage() {
  const [items, setItems] = useState<HiringItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ items: HiringItem[] }>('/api/v1/customers/me/hirings')
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load hirings'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <CustomerLayout title="My Hirings" subtitle="Workers selected and assigned to your jobs.">
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}
      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>
      ) : items.length === 0 ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-500">
          No active or completed hirings yet.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((h) => (
            <div key={h.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-slate-900">{h.job.title}</h2>
                  <p className="text-xs text-indigo-700 font-medium">
                    Hired: {h.worker.fullName} ({h.worker.workerCode}) • {h.worker.profession}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                  Work: {h.job.workStatus}
                </span>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Assigned: {new Date(h.assignedAt).toLocaleDateString()}</span>
                <Link
                  to={`/customer/jobs/${h.job.id}/applications`}
                  className="text-indigo-600 font-medium hover:underline"
                >
                  Manage Progress &amp; Review
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}
