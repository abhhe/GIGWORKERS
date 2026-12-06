import { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '../../api/client';
import { AdminLayout } from '../../components/AdminLayout';

interface AdminComplaintItem {
  id: string;
  category: string;
  reason: string;
  description: string;
  status: string;
  internalNotes: string;
  resolutionNotes: string | null;
  createdAt: string;
  reporter: { fullName: string; role: string };
  job: { id: string; title: string; status: string; workStatus: string } | null;
}

export function AdminComplaintsPage() {
  const [items, setItems] = useState<AdminComplaintItem[]>([]);
  const [disputes, setDisputes] = useState<Array<{ id: string; title: string; disputeReason: string | null }>>([]);
  const [internalNotes, setInternalNotes] = useState<Record<string, string>>({});
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([
      apiRequest<{ items: AdminComplaintItem[] }>('/api/v1/admin/complaints'),
      apiRequest<{ items: Array<{ id: string; title: string; disputeReason: string | null }> }>(
        '/api/v1/admin/disputes'
      ),
    ])
      .then(([cRes, dRes]) => {
        setItems(cRes.items);
        setDisputes(dRes.items);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load complaints'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateComplaint = async (id: string, status: string) => {
    setError('');
    setMsg('');
    try {
      await apiRequest(`/api/v1/admin/complaints/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          internalNotes: internalNotes[id] || undefined,
          resolutionNotes: resolutionNotes[id] || undefined,
          note: resolutionNotes[id] || `Updated to ${status}`,
        }),
      });
      setMsg(`Complaint updated to ${status}.`);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update complaint');
    }
  };

  return (
    <AdminLayout
      title="Complaints & Job Disputes"
      subtitle="Investigate reports, record internal notes, and resolve disputes transparently."
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}
      {msg && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
          {msg}
        </div>
      )}

      {disputes.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
          <h2 className="font-semibold text-amber-900 text-sm mb-2">
            Active Job Disputes ({disputes.length})
          </h2>
          <div className="space-y-1 text-xs text-amber-800">
            {disputes.map((d) => (
              <div key={d.id}>
                <strong>{d.title}:</strong> {d.disputeReason || 'No reason provided'}
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>
      ) : items.length === 0 ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-500">
          No complaints submitted.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((c) => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900">{c.reason}</h3>
                  <p className="text-xs text-slate-500">
                    Category: {c.category} • Reporter: {c.reporter.fullName} ({c.reporter.role})
                    {c.job ? ` • Job: ${c.job.title}` : ''}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                  {c.status}
                </span>
              </div>

              <p className="text-sm text-slate-700">{c.description}</p>
              {c.internalNotes && (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                  <strong>Internal Admin Notes:</strong> {c.internalNotes}
                </div>
              )}

              {c.status !== 'CLOSED' && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <input
                    type="text"
                    value={internalNotes[c.id] || ''}
                    onChange={(e) =>
                      setInternalNotes((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    placeholder="Internal admin note (hidden from users)..."
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    type="text"
                    value={resolutionNotes[c.id] || ''}
                    onChange={(e) =>
                      setResolutionNotes((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    placeholder="Public resolution / status note..."
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                  />
                  <div className="flex flex-wrap gap-2">
                    {c.status === 'OPEN' && (
                      <button
                        onClick={() => updateComplaint(c.id, 'UNDER_REVIEW')}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium"
                      >
                        Mark Under Review
                      </button>
                    )}
                    {['OPEN', 'UNDER_REVIEW', 'WAITING_FOR_INFORMATION'].includes(c.status) && (
                      <>
                        <button
                          onClick={() => updateComplaint(c.id, 'RESOLVED')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium"
                        >
                          Resolve
                        </button>
                        <button
                          onClick={() => updateComplaint(c.id, 'REJECTED')}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => updateComplaint(c.id, 'CLOSED')}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
