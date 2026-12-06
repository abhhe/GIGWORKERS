import { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '../../api/client';
import { AdminLayout } from '../../components/AdminLayout';

interface AuditItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
  actor: { fullName: string; email: string | null; role: string };
}

export function AdminAuditLogsPage() {
  const [items, setItems] = useState<AuditItem[]>([]);
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (actionFilter.trim()) params.set('action', actionFilter.trim());
    apiRequest<{ items: AuditItem[]; pagination: { totalPages: number } }>(
      `/api/v1/admin/audit-logs?${params.toString()}`
    )
      .then((res) => {
        setItems(res.items);
        setTotalPages(res.pagination.totalPages);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load audit logs'));
  }, [page, actionFilter]);

  return (
    <AdminLayout
      title="Immutable Audit Logs"
      subtitle="Read-only record of administrative actions, verifications, restrictions, and moderation."
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mb-4">
        <input
          type="text"
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by action (e.g. VERIFICATION, RESTRICT, MODERATE)..."
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm w-full max-w-sm"
        />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">Timestamp</th>
              <th className="p-3">Actor</th>
              <th className="p-3">Action</th>
              <th className="p-3">Target</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {items.map((log) => (
              <tr key={log.id}>
                <td className="p-3 whitespace-nowrap text-slate-500">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td className="p-3 font-medium text-slate-800">{log.actor.fullName}</td>
                <td className="p-3 font-mono font-semibold text-indigo-700">{log.action}</td>
                <td className="p-3">
                  {log.entityType} ({log.entityId.slice(0, 8)}...)
                </td>
                <td className="p-3 font-mono text-slate-600 max-w-md truncate">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex justify-center gap-2 text-sm">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1 border rounded disabled:opacity-40"
          >
            Prev
          </button>
          <span>
            Page {page} / {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1 border rounded disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </AdminLayout>
  );
}
