import React, { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '../../api/client';
import { AdminLayout } from '../../components/AdminLayout';

interface AdminUserItem {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: string;
  isActive: boolean;
  isSample: boolean;
  createdAt: string;
  workerProfile: { workerCode: string; profession: string; verificationStatus: string } | null;
  customerProfile: { customerType: string; city: string } | null;
}

interface AdminJobItem {
  id: string;
  title: string;
  tradeCategory: string;
  city: string;
  status: string;
  customer: { fullName: string };
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [jobs, setJobs] = useState<AdminJobItem[]>([]);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = (targetPage = page) => {
    const params = new URLSearchParams({ page: String(targetPage), limit: '10' });
    if (q.trim()) params.set('q', q.trim());
    if (role) params.set('role', role);

    Promise.all([
      apiRequest<{ items: AdminUserItem[]; pagination: { totalPages: number } }>(
        `/api/v1/admin/users?${params.toString()}`
      ),
      apiRequest<{ items: AdminJobItem[] }>('/api/v1/admin/jobs?limit=10'),
    ])
      .then(([uRes, jRes]) => {
        setUsers(uRes.items);
        setTotalPages(uRes.pagination.totalPages);
        setJobs(jRes.items);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load users'));
  };

  useEffect(() => {
    load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, role]);

  const toggleUserStatus = async (user: AdminUserItem) => {
    const reason = window.prompt(
      `Enter reason to ${user.isActive ? 'restrict' : 'reactivate'} ${user.fullName}:`
    );
    if (!reason || reason.trim().length < 4) return;
    setError('');
    setMsg('');
    try {
      await apiRequest(`/api/v1/admin/users/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !user.isActive, reason }),
      });
      setMsg(`User ${user.fullName} updated.`);
      load(page);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update user status');
    }
  };

  const hideJob = async (jobId: string, currentStatus: string) => {
    const targetStatus = currentStatus === 'MODERATED_HIDDEN' ? 'OPEN' : 'MODERATED_HIDDEN';
    const reason = window.prompt(`Enter reason to set job to ${targetStatus}:`);
    if (!reason || reason.trim().length < 4) return;
    try {
      await apiRequest(`/api/v1/admin/jobs/${jobId}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ status: targetStatus, reason }),
      });
      setMsg(`Job updated to ${targetStatus}.`);
      load(page);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to moderate job');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    load(1);
  };

  return (
    <AdminLayout
      title="Users & Marketplace Jobs"
      subtitle="Search accounts, manage account restrictions, and moderate posted jobs."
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

      <form onSubmit={handleSearch} className="flex flex-wrap gap-2 mb-4">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, email, or phone..."
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm flex-1 min-w-[200px]"
        />
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
        >
          <option value="">All Roles</option>
          <option value="WORKER">Workers</option>
          <option value="CUSTOMER">Customers</option>
          <option value="ADMIN">Admins</option>
        </select>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
        >
          Search
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto mb-6">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">User</th>
              <th className="p-3">Role</th>
              <th className="p-3">Details</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3">
                  <div className="font-medium text-slate-900">{u.fullName}</div>
                  <div className="text-xs text-slate-500">{u.email || u.phone}</div>
                </td>
                <td className="p-3 text-xs font-semibold">{u.role}</td>
                <td className="p-3 text-xs text-slate-600">
                  {u.workerProfile
                    ? `${u.workerProfile.workerCode} • ${u.workerProfile.profession}`
                    : u.customerProfile
                      ? `${u.customerProfile.customerType} • ${u.customerProfile.city}`
                      : 'Admin'}
                </td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {u.isActive ? 'Active' : 'Restricted'}
                  </span>
                </td>
                <td className="p-3">
                  {u.role !== 'ADMIN' && (
                    <button
                      onClick={() => toggleUserStatus(u)}
                      className="px-3 py-1 rounded border border-slate-300 text-xs font-medium hover:bg-slate-50"
                    >
                      {u.isActive ? 'Restrict Account' : 'Reactivate Account'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mb-6 text-sm">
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

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Recent Jobs</h2>
        <div className="space-y-2 text-sm">
          {jobs.map((j) => (
            <div key={j.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
              <div>
                <div className="font-medium text-slate-900">{j.title}</div>
                <div className="text-xs text-slate-500">
                  {j.tradeCategory} • {j.city} • By {j.customer.fullName} • Status: {j.status}
                </div>
              </div>
              <button
                onClick={() => hideJob(j.id, j.status)}
                className="px-3 py-1 rounded border border-slate-300 text-xs font-medium bg-white"
              >
                {j.status === 'MODERATED_HIDDEN' ? 'Restore Job' : 'Hide Job'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
