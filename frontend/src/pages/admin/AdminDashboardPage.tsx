import { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '../../api/client';
import { AdminLayout } from '../../components/AdminLayout';

interface AdminStats {
  totalUsers: number;
  totalWorkers: number;
  totalCustomers: number;
  verifiedWorkers: number;
  pendingVerifications: number;
  approvedVerifications: number;
  rejectedVerifications: number;
  activeJobs: number;
  pendingApplications: number;
  completedJobs: number;
  openComplaints: number;
  disputedJobs: number;
  recentActivity: Array<{
    id: string;
    action: string;
    entityType: string;
    createdAt: string;
    actor: { fullName: string; role: string };
  }>;
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [aiStatus, setAiStatus] = useState<{
    configured: boolean;
    provider: string;
    model: string;
    available: boolean;
    lastErrorCategory: string;
  } | null>(null);
  const [aiTestResult, setAiTestResult] = useState('');

  const loadStats = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    apiRequest<AdminStats>(`/api/v1/admin/stats?${params.toString()}`)
      .then(setStats)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load admin stats'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStats();
    apiRequest<{
      configured: boolean;
      provider: string;
      model: string;
      available: boolean;
      lastErrorCategory: string;
    }>('/api/v1/ai/status')
      .then(setAiStatus)
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTestAi = async () => {
    setAiTestResult('Testing...');
    try {
      const res = await apiRequest<{ ok: boolean; mode: string; errorCategory: string }>(
        '/api/v1/ai/status/test',
        { method: 'POST' }
      );
      setAiTestResult(
        res.ok
          ? 'Live AI connectivity succeeded!'
          : `Unavailable (${res.errorCategory}) — deterministic fallback active.`
      );
      apiRequest<typeof aiStatus>('/api/v1/ai/status').then(setAiStatus).catch(() => {});
    } catch {
      setAiTestResult('Connectivity test failed.');
    }
  };

  return (
    <AdminLayout
      title="Admin Dashboard"
      subtitle="Live database-backed operational metrics and platform activity."
    >
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">From Date</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">To Date</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <button
          onClick={loadStats}
          className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          Apply Date Filter
        </button>
      </div>

      {loading && <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
          {error}
        </div>
      )}

      {stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Workers', value: stats.totalWorkers },
              { label: 'Total Customers', value: stats.totalCustomers },
              { label: 'Pending Verifications', value: stats.pendingVerifications },
              { label: 'Approved / Rejected Verif.', value: `${stats.approvedVerifications} / ${stats.rejectedVerifications}` },
              { label: 'Active Jobs', value: stats.activeJobs },
              { label: 'Pending Applications', value: stats.pendingApplications },
              { label: 'Completed Jobs', value: stats.completedJobs },
              { label: 'Open Complaints / Disputes', value: `${stats.openComplaints} / ${stats.disputedJobs}` },
            ].map((card) => (
              <div key={card.label} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs font-medium text-slate-500">{card.label}</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{card.value}</div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="font-semibold text-slate-900">AI Service Diagnostics</h2>
              <button
                type="button"
                onClick={handleTestAi}
                className="px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-700 text-xs font-medium hover:bg-indigo-50"
              >
                Test Live AI Connectivity
              </button>
            </div>
            {aiStatus && (
              <div className="text-xs text-slate-600 flex flex-wrap gap-4">
                <span>Provider: <strong>{aiStatus.provider}</strong></span>
                <span>Model: <strong>{aiStatus.model}</strong></span>
                <span>Configured: <strong>{aiStatus.configured ? 'Yes' : 'No'}</strong></span>
                <span>Status: <strong>{aiStatus.lastErrorCategory}</strong></span>
              </div>
            )}
            {aiTestResult && <p className="text-xs text-indigo-700 mt-2">{aiTestResult}</p>}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-semibold text-slate-900 mb-3">Recent Platform Audit Activity</h2>
            {stats.recentActivity.length === 0 ? (
              <p className="text-sm text-slate-500">No administrative activity recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {stats.recentActivity.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-50 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">{act.action}</span>{' '}
                      <span className="text-slate-500">on {act.entityType}</span>{' '}
                      <span className="text-xs text-slate-400">by {act.actor.fullName}</span>
                    </div>
                    <span className="text-xs text-slate-500">
                      {new Date(act.createdAt).toLocaleString()}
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
