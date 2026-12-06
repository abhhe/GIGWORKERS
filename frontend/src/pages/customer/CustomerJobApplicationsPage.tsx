import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError, apiRequest } from '../../api/client';
import { CustomerLayout } from '../../components/CustomerLayout';
import { AvailabilityBadge, VerificationBadge } from '../../components/StatusBadge';
import { JobItem } from '../../types';

interface ApplicantItem {
  id: string;
  coverNote: string;
  relevantExperienceYears: number;
  proposedRate: number | null;
  matchScore: number;
  matchExplanation: string[];
  status: string;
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

export function CustomerJobApplicationsPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const [job, setJob] = useState<JobItem | null>(null);
  const [applications, setApplications] = useState<ApplicantItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = async () => {
    if (!jobId) return;
    setLoading(true);
    setError('');
    try {
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const [jobRes, appRes] = await Promise.all([
        apiRequest<{ job: JobItem }>(`/api/v1/jobs/${jobId}`),
        apiRequest<{ items: ApplicantItem[] }>(`/api/v1/jobs/${jobId}/applications${qs}`),
      ]);
      setJob(jobRes.job);
      setApplications(appRes.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId, statusFilter]);

  const updateAppStatus = async (appId: string, status: string) => {
    setError('');
    setActionMsg('');
    try {
      await apiRequest(`/api/v1/applications/${appId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setActionMsg(`Application updated to ${status}.`);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update status');
    }
  };

  const acceptApplicant = async (appId: string) => {
    setError('');
    setActionMsg('');
    try {
      await apiRequest(`/api/v1/applications/${appId}/accept`, { method: 'POST' });
      setActionMsg('Worker hired and assigned to this job!');
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not accept applicant');
    }
  };

  const triggerJobAction = async (endpoint: string, body?: Record<string, unknown>) => {
    if (!jobId) return;
    setError('');
    setActionMsg('');
    try {
      await apiRequest(`/api/v1/jobs/${jobId}/${endpoint}`, {
        method: 'POST',
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      setActionMsg('Job workflow updated.');
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Action failed');
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobId) return;
    setError('');
    try {
      await apiRequest(`/api/v1/jobs/${jobId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: Number(rating), comment }),
      });
      setActionMsg('Thank you! Your review has been submitted.');
      setComment('');
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit review');
    }
  };

  return (
    <CustomerLayout
      title={job ? `Manage: ${job.title}` : 'Job Applications'}
      subtitle={job ? `Status: ${job.status} • Work Status: ${job.workStatus}` : undefined}
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}
      {actionMsg && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
          {actionMsg}
        </div>
      )}

      {job && job.assignments && job.assignments.length > 0 && (
        <div className="bg-white border border-indigo-200 rounded-xl p-5 mb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-slate-900">Hired Worker &amp; Work Progress</h2>
              <p className="text-xs text-slate-500">
                Assigned: {job.assignments.map((a) => `${a.workerName} (${a.workerCode})`).join(', ')}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
              {job.workStatus}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {job.workStatus === 'NOT_STARTED' && (
              <button
                onClick={() => triggerJobAction('start')}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium"
              >
                Start Work
              </button>
            )}
            {job.workStatus === 'IN_PROGRESS' && (
              <button
                onClick={() => triggerJobAction('completion-request')}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium"
              >
                Request Completion Confirmation
              </button>
            )}
            {job.workStatus === 'COMPLETION_REQUESTED' &&
              job.completionRequestedBy === 'WORKER' && (
                <button
                  onClick={() => triggerJobAction('completion-confirm')}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium"
                >
                  Confirm Work Completed
                </button>
              )}
          </div>

          {job.workStatus === 'COMPLETED' && !job.hasReview && (
            <form onSubmit={submitReview} className="pt-4 border-t border-slate-200 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Submit Customer Review</h3>
              <div className="flex items-center gap-3">
                <label className="text-xs font-medium text-slate-600">Rating:</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value={5}>5 - Excellent</option>
                  <option value={4}>4 - Good</option>
                  <option value={3}>3 - Satisfactory</option>
                  <option value={2}>2 - Needs Improvement</option>
                  <option value={1}>1 - Poor</option>
                </select>
              </div>
              <textarea
                rows={2}
                required
                minLength={5}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your genuine feedback on work quality and punctuality..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium"
              >
                Submit Review
              </button>
            </form>
          )}
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-slate-900">Applicants ({applications.length})</h2>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="SHORTLISTED">Shortlisted</option>
          <option value="CONTACTED">Contacted</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>
      ) : applications.length === 0 ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-500">
          No applications received yet.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div key={app.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{app.worker.fullName}</h3>
                    <span className="text-xs font-mono text-slate-400">
                      {app.worker.workerCode}
                    </span>
                  </div>
                  <p className="text-xs text-indigo-700 font-medium">
                    {app.worker.profession} • {app.worker.experienceYears} yrs exp •{' '}
                    {app.worker.city} • {app.worker.portfolioCount} portfolio project(s)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                    {app.matchScore}% Match
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                    {app.status}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <AvailabilityBadge status={app.worker.availabilityStatus} />
                <VerificationBadge status={app.worker.verificationStatus} />
              </div>

              <p className="text-sm text-slate-700">{app.coverNote}</p>

              {app.matchExplanation.length > 0 && (
                <div className="text-xs text-indigo-800 bg-indigo-50/60 p-2.5 rounded-lg">
                  {app.matchExplanation.join(' • ')}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex gap-2">
                  <Link
                    to={`/w/${app.worker.workerCode}`}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                  >
                    View Profile
                  </Link>
                  <Link
                    to={`/w/${app.worker.workerCode}/portfolio`}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                  >
                    Portfolio
                  </Link>
                </div>

                <div className="flex flex-wrap gap-2">
                  {app.status === 'PENDING' && (
                    <button
                      onClick={() => updateAppStatus(app.id, 'SHORTLISTED')}
                      className="px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-700 font-medium"
                    >
                      Shortlist
                    </button>
                  )}
                  {app.status === 'SHORTLISTED' && (
                    <button
                      onClick={() => updateAppStatus(app.id, 'CONTACTED')}
                      className="px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-700 font-medium"
                    >
                      Mark Contacted
                    </button>
                  )}
                  {['PENDING', 'SHORTLISTED', 'CONTACTED'].includes(app.status) && (
                    <>
                      <button
                        onClick={() => acceptApplicant(app.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700"
                      >
                        Accept &amp; Hire
                      </button>
                      <button
                        onClick={() => updateAppStatus(app.id, 'REJECTED')}
                        className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600"
                      >
                        Reject
                      </button>
                    </>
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
