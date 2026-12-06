import { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '../../api/client';
import { AdminLayout } from '../../components/AdminLayout';

interface ModerationData {
  reportedReviews: Array<{
    id: string;
    rating: number;
    comment: string;
    isReported: boolean;
    isHidden: boolean;
    reportReason: string | null;
    customer: { fullName: string };
    workerProfile: { workerCode: string; user: { fullName: string } };
  }>;
  moderatedJobs: Array<{
    id: string;
    title: string;
    tradeCategory: string;
    city: string;
    status: string;
  }>;
  moderationHistory: Array<{
    id: string;
    targetType: string;
    targetId: string;
    action: string;
    reason: string;
    createdAt: string;
  }>;
}

export function AdminModerationPage() {
  const [data, setData] = useState<ModerationData | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    apiRequest<ModerationData>('/api/v1/admin/moderation/reported')
      .then(setData)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load moderation'));
  };

  useEffect(() => {
    load();
  }, []);

  const moderateReview = async (id: string, isHidden: boolean) => {
    const modReason = reason.trim() || window.prompt('Enter moderation reason (min 4 chars):') || '';
    if (modReason.trim().length < 4) return;
    setError('');
    try {
      await apiRequest(`/api/v1/admin/reviews/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ isHidden, reason: modReason }),
      });
      setMsg(`Review ${isHidden ? 'hidden' : 'restored'}.`);
      setReason('');
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Moderation failed');
    }
  };

  const restoreJob = async (id: string) => {
    const modReason = reason.trim() || window.prompt('Enter restore reason:') || '';
    if (modReason.trim().length < 4) return;
    try {
      await apiRequest(`/api/v1/admin/jobs/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'OPEN', reason: modReason }),
      });
      setMsg('Job restored to OPEN.');
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Restore failed');
    }
  };

  return (
    <AdminLayout
      title="Content Moderation"
      subtitle="Review reported reviews, hidden jobs, and moderation action history."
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

      <div className="mb-4">
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Default moderation reason for actions below..."
          className="w-full max-w-md px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
        />
      </div>

      {data && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-semibold text-slate-900 mb-3">
              Reported / Moderated Reviews ({data.reportedReviews.length})
            </h2>
            {data.reportedReviews.length === 0 ? (
              <p className="text-sm text-slate-500">No reported reviews.</p>
            ) : (
              <div className="space-y-3">
                {data.reportedReviews.map((r) => (
                  <div key={r.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold">
                        {r.customer.fullName} → {r.workerProfile.user.fullName} (
                        {r.workerProfile.workerCode})
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-white border border-slate-200">
                        {r.isHidden ? 'HIDDEN' : 'VISIBLE'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 mt-1">{r.comment}</p>
                    {r.reportReason && (
                      <p className="text-xs text-rose-600 mt-1">Report reason: {r.reportReason}</p>
                    )}
                    <div className="mt-2">
                      <button
                        onClick={() => moderateReview(r.id, !r.isHidden)}
                        className="px-3 py-1 rounded bg-slate-800 text-white text-xs font-medium"
                      >
                        {r.isHidden ? 'Restore Review' : 'Hide Review'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-semibold text-slate-900 mb-3">
              Hidden Jobs ({data.moderatedJobs.length})
            </h2>
            {data.moderatedJobs.length === 0 ? (
              <p className="text-sm text-slate-500">No hidden jobs.</p>
            ) : (
              <div className="space-y-2">
                {data.moderatedJobs.map((j) => (
                  <div
                    key={j.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-50 text-sm"
                  >
                    <span>
                      {j.title} ({j.tradeCategory}, {j.city})
                    </span>
                    <button
                      onClick={() => restoreJob(j.id)}
                      className="px-3 py-1 rounded border border-emerald-300 text-emerald-700 text-xs font-medium"
                    >
                      Restore Job
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-semibold text-slate-900 mb-3">Moderation History</h2>
            {data.moderationHistory.length === 0 ? (
              <p className="text-sm text-slate-500">No moderation actions recorded yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {data.moderationHistory.map((m) => (
                  <div key={m.id} className="p-2.5 rounded bg-slate-50 flex justify-between">
                    <span>
                      <strong>{m.action}</strong> {m.targetType}: {m.reason}
                    </span>
                    <span className="text-slate-400">
                      {new Date(m.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
