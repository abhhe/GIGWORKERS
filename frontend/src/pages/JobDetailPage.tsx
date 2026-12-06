import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, MapPin } from 'lucide-react';
import { ApiError, apiRequest } from '../api/client';
import { ReadAloudButton } from '../components/ReadAloudButton';
import { useAuth } from '../context/AuthContext';
import { JobItem } from '../types';

export function JobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const { user } = useAuth();

  const [job, setJob] = useState<JobItem | null>(null);
  const [canApply, setCanApply] = useState(false);
  const [cannotApplyReason, setCannotApplyReason] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [coverNote, setCoverNote] = useState('');
  const [relevantExperienceYears, setRelevantExperienceYears] = useState(0);
  const [proposedRate, setProposedRate] = useState('');
  const [applySuccess, setApplySuccess] = useState('');
  const [applyError, setApplyError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadJob = () => {
    if (!jobId) return;
    setLoading(true);
    apiRequest<{
      job: JobItem;
      canApply: boolean;
      cannotApplyReason: string | null;
    }>(`/api/v1/jobs/${jobId}`)
      .then((res) => {
        setJob(res.job);
        setCanApply(res.canApply);
        setCannotApplyReason(res.cannotApplyReason);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Unable to load job'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadJob();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobId) return;
    setSubmitting(true);
    setApplyError('');
    setApplySuccess('');

    try {
      await apiRequest(`/api/v1/jobs/${jobId}/applications`, {
        method: 'POST',
        body: JSON.stringify({
          coverNote,
          relevantExperienceYears: Number(relevantExperienceYears),
          proposedRate: proposedRate ? Number(proposedRate) : null,
        }),
      });
      setApplySuccess('Application submitted successfully!');
      loadJob();
    } catch (err) {
      setApplyError(err instanceof ApiError ? err.message : 'Failed to apply');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWorkAction = async (endpoint: string) => {
    if (!jobId) return;
    setError('');
    try {
      await apiRequest(`/api/v1/jobs/${jobId}/${endpoint}`, { method: 'POST' });
      loadJob();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Action failed');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link to="/jobs" className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to Jobs
      </Link>

      {loading && <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
          {error}
        </div>
      )}

      {job && (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{job.title}</h1>
                <p className="text-base font-medium text-indigo-700 mt-0.5">{job.tradeCategory}</p>
                {job.customer && (
                  <p className="text-xs text-slate-500 mt-1">
                    Posted by {job.customer.fullName} ({job.customer.customerType}) •{' '}
                    {new Date(job.createdAt).toLocaleDateString()}
                  </p>
                )}
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                  Job Status: {job.status}
                </span>
                <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                  Work Status: {job.workStatus}
                </span>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 pt-4 border-t border-slate-200 text-sm text-slate-700">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>{[job.area, job.city, job.state].filter(Boolean).join(', ')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-slate-400" />
                <span>
                  {job.workType} • {job.workersRequired} position(s)
                </span>
              </div>
              <div className="font-semibold">
                {job.budgetMin || job.budgetMax
                  ? `₹${job.budgetMin ?? 0} – ₹${job.budgetMax ?? ''} (${job.budgetType})`
                  : job.budgetType}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2 mb-1">
                <h2 className="text-sm font-semibold text-slate-900">Description</h2>
                <ReadAloudButton text={`${job.title}. ${job.tradeCategory} in ${job.city}. ${job.description}`} />
              </div>
              <p className="text-sm text-slate-700 whitespace-pre-line">{job.description}</p>
            </div>

            {job.requiredSkills.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {job.requiredSkills.map((s) => (
                  <span
                    key={s.id}
                    className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          {user?.role === 'WORKER' && job.workStatus === 'IN_PROGRESS' && (
            <div className="bg-white border border-indigo-200 rounded-xl p-5 flex items-center justify-between">
              <div className="text-sm text-slate-700">
                Work is currently <strong>IN_PROGRESS</strong>. Finished the job?
              </div>
              <button
                onClick={() => handleWorkAction('completion-request')}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
              >
                Request Completion Confirmation
              </button>
            </div>
          )}

          {user?.role === 'WORKER' &&
            job.workStatus === 'COMPLETION_REQUESTED' &&
            job.completionRequestedBy === 'CUSTOMER' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-center justify-between">
                <div className="text-sm text-amber-900">
                  Customer requested completion confirmation. Confirm to finalize!
                </div>
                <button
                  onClick={() => handleWorkAction('completion-confirm')}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium"
                >
                  Confirm Completion
                </button>
              </div>
            )}

          {applySuccess && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
              {applySuccess}
            </div>
          )}

          {canApply ? (
            <form
              onSubmit={handleApply}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-lg font-semibold text-slate-900">Apply for this Job</h2>
              {applyError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
                  {applyError}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Application Message
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Explain your relevant experience and availability..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Relevant Experience (Years)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={relevantExperienceYears}
                    onChange={(e) => setRelevantExperienceYears(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Proposed Rate (INR, optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={proposedRate}
                    onChange={(e) => setProposedRate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </form>
          ) : (
            cannotApplyReason && (
              <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-700">
                {cannotApplyReason}
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
