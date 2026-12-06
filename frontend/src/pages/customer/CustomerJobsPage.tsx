import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Trash2 } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { CustomerLayout } from '../../components/CustomerLayout';
import { JobItem } from '../../types';

export function CustomerJobsPage() {
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    apiRequest<{ items: JobItem[] }>('/api/v1/customers/me/jobs')
      .then((res) => setJobs(res.items))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load jobs'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (jobId: string, status: string) => {
    try {
      await apiRequest(`/api/v1/jobs/${jobId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update status');
    }
  };

  const deleteDraft = async (jobId: string) => {
    if (!window.confirm('Delete this draft job?')) return;
    try {
      await apiRequest(`/api/v1/jobs/${jobId}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete draft');
    }
  };

  return (
    <CustomerLayout
      title="My Posted Jobs"
      subtitle="Manage job requirements, review applicants, and track work progress."
      actions={
        <Link
          to="/customer/jobs/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          <PlusCircle className="w-4 h-4" />
          Post a Job
        </Link>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading jobs...</div>
      ) : jobs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No jobs posted yet</h2>
          <p className="text-sm text-slate-500 mt-1">
            Publish your first job requirement to receive applications from skilled workers.
          </p>
          <Link
            to="/customer/jobs/new"
            className="inline-block mt-4 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
          >
            Post First Job
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div key={job.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-slate-900 text-lg">{job.title}</h2>
                  <p className="text-xs text-indigo-700 font-medium">
                    {job.tradeCategory} • {job.city} • {job.applicationCount} application(s) •{' '}
                    {job.assignmentCount}/{job.workersRequired} hired
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                    {job.status}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs">
                    {job.workStatus}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/customer/jobs/${job.id}/applications`}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700"
                  >
                    Manage Applications &amp; Work
                  </Link>
                  <Link
                    to={`/customer/jobs/${job.id}/edit`}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </Link>
                </div>

                <div className="flex flex-wrap gap-2">
                  {job.status === 'DRAFT' && (
                    <>
                      <button
                        onClick={() => updateStatus(job.id, 'OPEN')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-medium"
                      >
                        Publish
                      </button>
                      <button
                        onClick={() => deleteDraft(job.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Draft
                      </button>
                    </>
                  )}
                  {job.status === 'OPEN' && (
                    <>
                      <button
                        onClick={() => updateStatus(job.id, 'PAUSED')}
                        className="px-3 py-1.5 rounded-lg border border-amber-200 text-amber-700"
                      >
                        Pause
                      </button>
                      <button
                        onClick={() => updateStatus(job.id, 'CLOSED')}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600"
                      >
                        Close
                      </button>
                    </>
                  )}
                  {(job.status === 'PAUSED' || job.status === 'CLOSED') && (
                    <button
                      onClick={() => updateStatus(job.id, 'OPEN')}
                      className="px-3 py-1.5 rounded-lg border border-emerald-200 text-emerald-700"
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}
