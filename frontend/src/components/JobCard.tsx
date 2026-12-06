import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, MapPin, Wrench } from 'lucide-react';
import { URGENCY_STYLES, WORK_TYPE_LABELS } from '../constants/trades';
import { JobItem } from '../types';

interface JobCardProps {
  job: JobItem;
}

export function JobCard({ job }: JobCardProps) {
  return (
    <article className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-200 hover:shadow-sm transition-all">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0"
              aria-hidden="true"
            >
              <Wrench className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-indigo-700 truncate">
                {job.tradeCategory}
              </div>
              <div className="text-xs text-slate-600 truncate">
                {job.customer?.fullName || 'Verified Customer'}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                URGENCY_STYLES[job.urgency] || URGENCY_STYLES.NORMAL
              }`}
            >
              {job.urgency}
            </span>
            {job.isSample && (
              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                Sample
              </span>
            )}
          </div>
        </div>

        <div>
          <h2 className="font-semibold text-slate-900 text-base leading-snug line-clamp-2">
            {job.title}
          </h2>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <Calendar className="w-3 h-3" aria-hidden="true" />
            <span>Posted {new Date(job.createdAt).toLocaleDateString()}</span>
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

        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 pt-1">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            {[job.area, job.city].filter(Boolean).join(', ')}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            {WORK_TYPE_LABELS[job.workType] || job.workType} • {job.minExperienceYears}+ yrs
          </span>
        </div>

        {job.requiredSkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {job.requiredSkills.slice(0, 3).map((s) => (
              <span
                key={s.id}
                className="px-2.5 py-0.5 rounded-full bg-indigo-50/70 text-indigo-700 text-xs font-medium"
              >
                {s.name}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase font-semibold text-slate-500">Budget</div>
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
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
