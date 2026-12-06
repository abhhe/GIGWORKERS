import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Calendar,
  Clock,
  MapPin,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { ApiError, apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { JobItem } from '../types';

const PROFESSIONS = [
  'Electrician',
  'Plumber',
  'Carpenter',
  'Mason',
  'Painter',
  'Welder',
  'Construction Labourer',
  'Furniture Craftsman',
  'Tile Installer',
];

const WORK_TYPE_LABELS: Record<string, string> = {
  ONE_TIME: 'One-Time',
  DAILY: 'Daily Work',
  CONTRACT: 'Contract',
  LONG_TERM: 'Long-Term',
};

const URGENCY_STYLES: Record<string, string> = {
  IMMEDIATE: 'bg-rose-50 text-rose-700 border-rose-200',
  NORMAL: 'bg-slate-100 text-slate-700 border-slate-200',
  FLEXIBLE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function FindJobsPage() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [profession, setProfession] = useState('');
  const [city, setCity] = useState('');
  const [workType, setWorkType] = useState('');
  const [urgency, setUrgency] = useState('');
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);

  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const hasActiveFilters = Boolean(
    q.trim() || profession || city.trim() || workType || urgency
  );

  const fetchJobs = async (targetPage = page, overrideReset = false) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (!overrideReset) {
        if (q.trim()) params.set('q', q.trim());
        if (profession) params.set('profession', profession);
        if (city.trim()) params.set('city', city.trim());
        if (workType) params.set('workType', workType);
        if (urgency) params.set('urgency', urgency);
      }
      params.set('sort', sort);
      params.set('page', String(targetPage));
      params.set('limit', '9');

      const res = await apiRequest<{
        items: JobItem[];
        pagination: { total: number; totalPages: number };
      }>(`/api/v1/jobs?${params.toString()}`);

      setJobs(res.items);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load open jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, profession, workType, urgency, sort]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchJobs(1);
  };

  const handleResetFilters = () => {
    setQ('');
    setProfession('');
    setCity('');
    setWorkType('');
    setUrgency('');
    setSort('recent');
    setPage(1);
    fetchJobs(1, true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-indigo-700 text-white shadow-sm">
        <div className="grid lg:grid-cols-12 items-center">
          <div className="relative z-10 p-6 sm:p-8 lg:p-10 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-indigo-50 text-xs font-medium mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              KAAM-SETU Work Marketplace
            </span>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
              Find Work. Build Your Future.
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-indigo-100 max-w-xl leading-relaxed">
              Discover opportunities that match your skills, experience, and location from customers
              and contractors across India.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {user?.role === 'CUSTOMER' && (
                <Link
                  to="/customer/jobs/new"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50 transition-colors"
                >
                  Post a Job
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              {user?.role === 'WORKER' && (
                <Link
                  to="/worker/applications"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 text-white border border-white/25 text-sm font-medium hover:bg-white/25 transition-colors"
                >
                  View My Applications
                </Link>
              )}
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-5 relative h-60">
            <img
              src="/images/hero-workers.jpg"
              alt="Indian skilled workers collaborating in a workshop"
              loading="lazy"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-700 via-indigo-700/35 to-transparent" />
          </div>
        </div>
      </section>

      {/* Search & Filter Panel */}
      <section
        aria-label="Job search and filters"
        className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs"
      >
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
        >
          <div className="relative lg:col-span-4">
            <label htmlFor="job-search-q" className="sr-only">
              Search job title or skill
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
            <input
              id="job-search-q"
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search job title, skill, or keyword..."
              className="w-full h-11 pl-10 pr-9 bg-slate-50/60 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {q && (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={() => {
                  setQ('');
                  setPage(1);
                }}
                className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="job-profession" className="sr-only">
              Profession
            </label>
            <select
              id="job-profession"
              value={profession}
              onChange={(e) => {
                setProfession(e.target.value);
                setPage(1);
              }}
              className="w-full h-11 px-3 bg-slate-50/60 border border-slate-300 rounded-xl text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Professions</option>
              {PROFESSIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="relative lg:col-span-2">
            <label htmlFor="job-city" className="sr-only">
              City
            </label>
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
            <input
              id="job-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City (e.g. Hyderabad)"
              className="w-full h-11 pl-9 pr-3 bg-slate-50/60 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="job-work-type" className="sr-only">
              Work Type
            </label>
            <select
              id="job-work-type"
              value={workType}
              onChange={(e) => {
                setWorkType(e.target.value);
                setPage(1);
              }}
              className="w-full h-11 px-3 bg-slate-50/60 border border-slate-300 rounded-xl text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Work Types</option>
              <option value="ONE_TIME">One-Time Project</option>
              <option value="DAILY">Daily Work</option>
              <option value="CONTRACT">Contract</option>
              <option value="LONG_TERM">Long-Term</option>
            </select>
          </div>

          <button
            type="submit"
            className="lg:col-span-2 h-11 px-5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 transition-colors cursor-pointer"
          >
            Search Jobs
          </button>
        </form>

        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-slate-600">
              {loading ? (
                'Searching open jobs...'
              ) : (
                <>
                  Showing <span className="font-semibold text-slate-900">{total}</span> open job
                  {total === 1 ? '' : 's'}
                </>
              )}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filter &amp; Sort:
            </span>
            <select
              aria-label="Filter by urgency"
              value={urgency}
              onChange={(e) => {
                setUrgency(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 border border-slate-300 rounded-lg bg-white text-xs sm:text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Any Urgency</option>
              <option value="IMMEDIATE">Immediate</option>
              <option value="NORMAL">Normal</option>
              <option value="FLEXIBLE">Flexible</option>
            </select>

            <select
              aria-label="Sort jobs"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-9 px-3 border border-slate-300 rounded-lg bg-white text-xs sm:text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="recent">Most Recent</option>
              {user?.role === 'WORKER' && <option value="relevance">Best Match for Me</option>}
            </select>
          </div>
        </div>
      </section>

      {/* Results Area */}
      {error ? (
        <div
          role="alert"
          aria-live="polite"
          className="bg-rose-50 border border-rose-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-rose-900">Unable to load jobs</h2>
              <p className="text-sm text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchJobs(page)}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 shrink-0"
          >
            Retry
          </button>
        </div>
      ) : loading ? (
        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          aria-busy="true"
          aria-label="Loading jobs"
        >
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-200 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-slate-200 rounded w-1/2" />
                  <div className="h-3 bg-slate-100 rounded w-1/3" />
                </div>
              </div>
              <div className="h-5 bg-slate-200 rounded w-3/4" />
              <div className="h-10 bg-slate-100 rounded" />
              <div className="flex justify-between pt-3 border-t border-slate-100">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-9 bg-slate-200 rounded-xl w-28" />
              </div>
            </div>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl px-6 py-14 text-center shadow-xs">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-4">
            {hasActiveFilters ? (
              <SearchX className="w-7 h-7" />
            ) : (
              <Briefcase className="w-7 h-7" />
            )}
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            {hasActiveFilters ? 'No jobs match your search.' : 'No opportunities available yet.'}
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1.5 leading-relaxed">
            {hasActiveFilters
              ? 'Your current filters may be too restrictive. Clear filters to view all open opportunities.'
              : 'No customers have published open jobs right now. Please check back later or complete your worker profile.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
              >
                <RotateCcw className="w-4 h-4" />
                Clear Filters
              </button>
            )}
            <Link
              to="/workers"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50"
            >
              Browse Skilled Workers
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map((job) => (
            <article
              key={job.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-200 hover:shadow-sm transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                      <Wrench className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-indigo-700 truncate">
                        {job.tradeCategory}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {job.customer?.fullName || 'Verified Customer'}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        URGENCY_STYLES[job.urgency] || URGENCY_STYLES.NORMAL
                      }`}
                    >
                      {job.urgency}
                    </span>
                    {job.isSample && (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                        Sample
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <h2 className="font-semibold text-slate-900 text-base leading-snug line-clamp-2">
                    {job.title}
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Posted {new Date(job.createdAt).toLocaleDateString()}
                    {job.match && (
                      <span className="ml-auto px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                        {job.match.score}% Match
                      </span>
                    )}
                  </p>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {job.description}
                </p>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {[job.area, job.city].filter(Boolean).join(', ')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {WORK_TYPE_LABELS[job.workType] || job.workType} • {job.minExperienceYears}+ yrs
                  </span>
                </div>

                {job.requiredSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {job.requiredSkills.slice(0, 3).map((s) => (
                      <span
                        key={s.id}
                        className="px-2.5 py-0.5 rounded-full bg-indigo-50/70 text-indigo-700 text-[11px] font-medium"
                      >
                        {s.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] uppercase font-semibold text-slate-400">Budget</div>
                  <div className="text-sm font-bold text-slate-900">
                    {job.budgetMin || job.budgetMax
                      ? `₹${job.budgetMin ?? 0}–₹${job.budgetMax ?? ''}`
                      : job.budgetType}
                  </div>
                </div>
                <Link
                  to={`/jobs/${job.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors shrink-0"
                >
                  View &amp; Apply
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-slate-600">
            Page <span className="font-semibold text-slate-900">{page}</span> of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
