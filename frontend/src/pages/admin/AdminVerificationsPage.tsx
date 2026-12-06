import { useEffect, useState } from 'react';
import { ApiError, apiRequest, getStoredToken } from '../../api/client';
import { AdminLayout } from '../../components/AdminLayout';

interface VerificationItem {
  id: string;
  documentType: string;
  hasDocument: boolean;
  notes: string;
  checkedItems: string;
  status: string;
  reviewNotes: string | null;
  createdAt: string;
  worker: {
    workerCode: string;
    fullName: string;
    profession: string;
    city: string;
  };
  history: Array<{ id: string; fromStatus: string; toStatus: string; note: string; createdAt: string }>;
}

export function AdminVerificationsPage() {
  const [items, setItems] = useState<VerificationItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [checkedItems, setCheckedItems] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
    apiRequest<{ items: VerificationItem[] }>(`/api/v1/admin/verifications${qs}`)
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const decide = async (id: string, status: string) => {
    setError('');
    setMsg('');
    const note = reviewNotes[id] || '';
    if (note.trim().length < 3) {
      setError('Please enter review notes (at least 3 characters) before submitting.');
      return;
    }
    try {
      await apiRequest(`/api/v1/admin/verifications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          reviewNotes: note,
          checkedItems: checkedItems[id] || '',
        }),
      });
      setMsg(`Verification updated to ${status}.`);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update verification');
    }
  };

  const viewDocument = async (id: string) => {
    const token = getStoredToken();
    const res = await fetch(`/api/v1/admin/verifications/${id}/document`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (!res.ok) {
      setError('Unable to load private document');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <AdminLayout
      title="Worker Verification Queue"
      subtitle="Review submitted documents. Document review does not certify work competence."
    >
      <div className="mb-4 flex items-center justify-between">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="ADDITIONAL_INFORMATION_REQUIRED">Additional Info Required</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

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

      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>
      ) : items.length === 0 ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-500">
          No verification requests found.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((vr) => (
            <div key={vr.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    {vr.worker.fullName} ({vr.worker.workerCode})
                  </h2>
                  <p className="text-xs text-indigo-700 font-medium">
                    {vr.worker.profession} • {vr.worker.city} • Document: {vr.documentType}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                  {vr.status}
                </span>
              </div>

              {vr.notes && <p className="text-sm text-slate-600">Worker note: {vr.notes}</p>}

              {vr.hasDocument && (
                <button
                  type="button"
                  onClick={() => viewDocument(vr.id)}
                  className="px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-700 text-xs font-medium hover:bg-indigo-50"
                >
                  Inspect Submitted Document
                </button>
              )}

              {['PENDING', 'UNDER_REVIEW', 'ADDITIONAL_INFORMATION_REQUIRED'].includes(vr.status) && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <input
                    type="text"
                    value={checkedItems[vr.id] || ''}
                    onChange={(e) =>
                      setCheckedItems((prev) => ({ ...prev, [vr.id]: e.target.value }))
                    }
                    placeholder="What was checked (e.g. Name & photo ID matched)"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    type="text"
                    value={reviewNotes[vr.id] || ''}
                    onChange={(e) =>
                      setReviewNotes((prev) => ({ ...prev, [vr.id]: e.target.value }))
                    }
                    placeholder="Required review decision notes..."
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                  />
                  <div className="flex flex-wrap gap-2">
                    {vr.status === 'PENDING' && (
                      <button
                        onClick={() => decide(vr.id, 'UNDER_REVIEW')}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium"
                      >
                        Mark Under Review
                      </button>
                    )}
                    <button
                      onClick={() => decide(vr.id, 'ADDITIONAL_INFORMATION_REQUIRED')}
                      className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-800 text-xs font-medium"
                    >
                      Request Additional Info
                    </button>
                    <button
                      onClick={() => decide(vr.id, 'APPROVED')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium"
                    >
                      Approve Verification
                    </button>
                    <button
                      onClick={() => decide(vr.id, 'REJECTED')}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium"
                    >
                      Reject Verification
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
