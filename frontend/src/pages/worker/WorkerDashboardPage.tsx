import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  FolderKanban,
  IndianRupee,
  Plus,
  Search,
  Send,
  Sparkles,
  Star,
} from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { ReadAloudButton } from '../../components/ReadAloudButton';
import { AvailabilityBadge, VerificationBadge } from '../../components/StatusBadge';
import { WorkerLayout } from '../../components/WorkerLayout';
import { useLanguage } from '../../context/LanguageContext';
import { WorkerDashboardData, WorkerEarningsSummary } from '../../types';

function getActionRoute(action: string): string {
  const lower = action.toLowerCase();
  if (lower.includes('skill')) return '/worker/skills';
  if (lower.includes('project') || lower.includes('portfolio')) return '/worker/portfolio/new';
  return '/worker/profile/edit';
}

const QUICK_PROMPTS = [
  'How do I get my QR ID card?',
  'How to improve my KaamScore?',
  'How to add portfolio photos?',
];

export function WorkerDashboardPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<WorkerDashboardData | null>(null);
  const [earnings, setEarnings] = useState<WorkerEarningsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [question, setQuestion] = useState('');
  const [assistantAnswer, setAssistantAnswer] = useState<{ answer: string; mode: string } | null>(
    null
  );
  const [askingAi, setAskingAi] = useState(false);

  const askQuestion = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (trimmed.length < 3) return;
    setQuestion(trimmed);
    setAskingAi(true);
    try {
      const res = await apiRequest<{ answer: string; mode: string }>(
        '/api/v1/ai/worker-assistant',
        {
          method: 'POST',
          body: JSON.stringify({ question: trimmed }),
        }
      );
      setAssistantAnswer(res);
    } catch {
      setAssistantAnswer({
        answer: 'Assistant is temporarily unavailable. Use the sidebar links to manage your profile.',
        mode: 'fallback',
      });
    } finally {
      setAskingAi(false);
    }
  };

  const handleAskAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    await askQuestion(question);
  };

  useEffect(() => {
    Promise.all([
      apiRequest<WorkerDashboardData>('/api/v1/workers/me/dashboard'),
      apiRequest<WorkerEarningsSummary>('/api/v1/workers/me/earnings').catch(() => null),
    ])
      .then(([dash, earn]) => {
        setData(dash);
        if (earn) setEarnings(earn);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <WorkerLayout
      title={data ? `Welcome, ${data.fullName}` : 'Worker Dashboard'}
      subtitle={data ? `Worker ID: ${data.workerCode} • ${data.profession}` : undefined}
      actions={
        data && (
          <Link
            to="/worker/id-card"
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            View Digital ID &amp; QR
          </Link>
        )
      }
    >
      {loading && <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
          {error}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-2xl bg-indigo-700 text-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                Profile Status &amp; Visibility • {data.workerCode}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AvailabilityBadge status={data.availabilityStatus} />
                <VerificationBadge status={data.verificationStatus} />
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/15 text-white border border-white/25">
                  {data.isProfilePublic ? 'Publicly Visible' : 'Private Profile'}
                </span>
                {data.badges &&
                  data.badges.map((b) => (
                    <span
                      key={b.id}
                      title={b.description}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-400/20 text-amber-100 border border-amber-300/30"
                    >
                      <Award className="w-3 h-3" />
                      {b.label}
                    </span>
                  ))}
              </div>
            </div>
            <div className="text-left sm:text-right bg-white/10 border border-white/20 rounded-xl px-4 py-2.5">
              <div className="text-[11px] font-semibold uppercase text-indigo-100">KaamScore</div>
              <div className="text-2xl font-bold text-white">{data.kaamScore} / 100</div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs hover:border-indigo-200 transition-colors">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Portfolio Projects</span>
                <span className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center">
                  <FolderKanban className="w-4 h-4 text-indigo-600" />
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {data.stats.totalPortfolioProjects}
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs hover:border-emerald-200 transition-colors">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Completed Jobs</span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {data.stats.totalCompletedJobs}
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs hover:border-amber-200 transition-colors">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Applications</span>
                <span className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center">
                  <Briefcase className="w-4 h-4 text-amber-600" />
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {data.stats.applicationsSubmitted ?? data.stats.pendingApplications}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {data.stats.shortlistedApplications ?? 0} shortlisted •{' '}
                {data.stats.acceptedApplications ?? 0} accepted
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs hover:border-slate-300 transition-colors">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Profile Views</span>
                <span className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center">
                  <Eye className="w-4 h-4 text-slate-600" />
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {data.stats.profileViews}
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs hover:border-amber-200 transition-colors col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Customer Rating</span>
                <span className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center">
                  <Star className="w-4 h-4 text-amber-500" />
                </span>
              </div>
              <div className="text-lg font-bold text-slate-900 mt-2">
                {data.stats.averageRating !== null
                  ? `${data.stats.averageRating} / 5 (${data.stats.reviewCount})`
                  : 'No reviews yet'}
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-slate-900">Profile Completion</h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {data.profileCompletion.percentage}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all"
                  style={{ width: `${data.profileCompletion.percentage}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-2.5 leading-relaxed">
                {t('profileCompletenessNote')}
              </p>

              {data.profileCompletion.nextActions.length === 0 ? (
                <div className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Your profile is 100% complete!
                </div>
              ) : (
                <div className="mt-5 space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Recommended Next Steps
                  </div>
                  <div className="space-y-2">
                    {data.profileCompletion.nextActions.map((action, idx) => (
                      <Link
                        key={idx}
                        to={getActionRoute(action)}
                        className="group flex items-center justify-between gap-3 text-sm text-slate-700 bg-slate-50/80 hover:bg-indigo-50/60 border border-slate-200/80 hover:border-indigo-200 p-3 rounded-xl transition-colors"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <span className="leading-snug group-hover:text-slate-900">{action}</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    ))}
                  </div>
                  <div className="pt-3 flex flex-wrap gap-2.5">
                    <Link
                      to="/worker/profile/edit"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
                    >
                      Edit Profile <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to="/worker/portfolio/new"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 hover:border-slate-300 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-indigo-600" />
                      Add Portfolio Project
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
                  <Link
                    to="/worker/portfolio"
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    View Portfolio
                  </Link>
                </div>
                {data.recentActivity.length === 0 ? (
                  <div className="py-6 px-4 text-center bg-slate-50/80 border border-dashed border-slate-200 rounded-xl space-y-3">
                    <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-slate-700">No recent activity yet</p>
                      <p className="text-xs text-slate-500 max-w-xs mx-auto">
                        Add your first completed project or apply to open jobs to build your track
                        record.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <Link
                        to="/worker/portfolio/new"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Project
                      </Link>
                      <Link
                        to="/jobs"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
                      >
                        <Search className="w-3.5 h-3.5 text-slate-500" />
                        Find Jobs
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {data.recentActivity.map((act, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 text-sm p-3 rounded-xl bg-slate-50 border border-slate-200/70"
                      >
                        <span className="font-medium text-slate-800 truncate">{act.title}</span>
                        <span className="text-xs text-slate-500 shrink-0">
                          {new Date(act.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-linear-to-br from-indigo-50/80 via-white to-slate-50 border border-indigo-200/80 rounded-2xl p-5 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-indigo-950">
                    <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    KAAM-SETU Worker Assistant
                  </div>
                  <span className="text-[11px] font-medium text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-full">
                    Instant Guide
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => askQuestion(prompt)}
                      disabled={askingAi}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 hover:border-indigo-300 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAskAssistant} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask how to complete your profile, get your QR ID, or add photos..."
                    className="flex-1 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={askingAi || question.trim().length < 3}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer disabled:cursor-not-allowed shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {askingAi ? 'Thinking...' : 'Ask Assistant'}
                  </button>
                </form>

                {assistantAnswer && (
                  <div className="p-3.5 rounded-xl bg-white border border-indigo-200 text-sm text-slate-800 leading-relaxed shadow-2xs space-y-2">
                    <div>
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded mr-2">
                        {assistantAnswer.mode}
                      </span>
                      {assistantAnswer.answer}
                    </div>
                    <ReadAloudButton text={assistantAnswer.answer} />
                  </div>
                )}
              </div>

              {earnings && (
                <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                      <IndianRupee className="w-4 h-4 text-emerald-600" />
                      {t('earningsLedger')}
                    </h2>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      {earnings.completedJobsCount} completed
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="text-[11px] text-slate-500 font-medium">Total Recorded</div>
                      <div className="text-lg font-bold text-slate-900 mt-0.5">
                        ₹{earnings.totalEarnings.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="text-[11px] text-slate-500 font-medium">This Month</div>
                      <div className="text-lg font-bold text-slate-900 mt-0.5">
                        ₹{earnings.thisMonthEarnings.toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                  {earnings.entries.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {earnings.entries.slice(0, 3).map((e) => (
                        <div
                          key={e.assignmentId}
                          className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50"
                        >
                          <span className="font-medium text-slate-700 truncate">{e.jobTitle}</span>
                          <span className="font-semibold text-slate-900 shrink-0">
                            ₹{e.amount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </WorkerLayout>
  );
}
