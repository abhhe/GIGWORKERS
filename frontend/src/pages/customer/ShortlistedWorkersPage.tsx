import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { CustomerLayout } from '../../components/CustomerLayout';
import { AvailabilityBadge, VerificationBadge } from '../../components/StatusBadge';

interface ShortlistEntry {
  id: string;
  notes: string;
  createdAt: string;
  worker: {
    workerCode: string;
    fullName: string;
    profession: string;
    experienceYears: number;
    city: string;
    area: string | null;
    availabilityStatus: string;
    verificationStatus: string;
    portfolioCount: number;
    averageRating: number | null;
    reviewCount: number;
    skills: string[];
  };
}

export function ShortlistedWorkersPage() {
  const [items, setItems] = useState<ShortlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ items: ShortlistEntry[] }>('/api/v1/customers/me/shortlist')
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load shortlist'))
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = async (workerCode: string) => {
    try {
      await apiRequest(`/api/v1/customers/me/shortlist/${workerCode}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((i) => i.worker.workerCode !== workerCode));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to remove worker');
    }
  };

  return (
    <CustomerLayout
      title="Shortlisted Workers"
      subtitle="Workers you have saved for upcoming projects."
      actions={
        <Link
          to="/workers"
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          Find More Workers
        </Link>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading shortlist...</div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No shortlisted workers yet</h2>
          <p className="text-sm text-slate-500 mt-1">
            Browse workers and click the bookmark icon to save them here.
          </p>
          <Link
            to="/workers"
            className="inline-block mt-4 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
          >
            Browse Workers
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((entry) => (
            <div
              key={entry.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{entry.worker.fullName}</h3>
                    <p className="text-sm font-medium text-indigo-700">{entry.worker.profession}</p>
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    {entry.worker.workerCode}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-2">
                  <AvailabilityBadge status={entry.worker.availabilityStatus} />
                  <VerificationBadge status={entry.worker.verificationStatus} />
                </div>

                <p className="text-xs text-slate-600 mt-3">
                  {[entry.worker.area, entry.worker.city].filter(Boolean).join(', ')} •{' '}
                  {entry.worker.experienceYears} yrs exp • {entry.worker.portfolioCount} project(s)
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to={`/w/${entry.worker.workerCode}`}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
                >
                  View Profile
                </Link>
                <button
                  type="button"
                  onClick={() => handleRemove(entry.worker.workerCode)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-xs hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}
