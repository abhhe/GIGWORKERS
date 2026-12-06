import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  FolderKanban,
  GitCompare,
  MapPin,
  Star,
  User,
} from 'lucide-react';
import { AvailabilityBadge, VerificationBadge } from './StatusBadge';
import { WorkerSearchItem } from '../types';

export function WorkerCard({
  worker,
  isShortlisted,
  isCompared,
  onToggleShortlist,
  onToggleCompare,
}: {
  worker: WorkerSearchItem;
  isShortlisted?: boolean;
  isCompared?: boolean;
  onToggleShortlist?: (workerCode: string) => void;
  onToggleCompare?: (workerCode: string) => void;
}) {
  const [showFactors, setShowFactors] = useState(false);
  const locationText = [worker.location?.area, worker.location?.city].filter(Boolean).join(', ');

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-200 hover:shadow-sm transition-all">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {worker.profilePhotoUrl ? (
              <img
                src={worker.profilePhotoUrl}
                alt={worker.fullName}
                className="w-12 h-12 rounded-xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                <User className="w-6 h-6" />
              </div>
            )}
            <div>
              <h3 className="font-semibold text-slate-900 leading-tight">{worker.fullName}</h3>
              <p className="text-sm font-medium text-indigo-700">{worker.profession}</p>
              <span className="text-[11px] font-mono text-slate-400">{worker.workerCode}</span>
            </div>
          </div>

          {worker.isSample && (
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
              Sample
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <AvailabilityBadge status={worker.availabilityStatus} />
          <VerificationBadge status={worker.verificationStatus} />
          {worker.distanceKm !== null && worker.distanceKm !== undefined && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
              {worker.distanceKm} km away
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{locationText || worker.location?.city || ''}</span>
          </div>
          <div className="flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{worker.experienceYears} yrs exp</span>
          </div>
          <div className="flex items-center gap-1">
            <FolderKanban className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{worker.portfolioCount} project(s)</span>
          </div>
          <div className="flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>
              {worker.averageRating !== null
                ? `${worker.averageRating}/5 (${worker.reviewCount})`
                : 'No reviews yet'}
            </span>
          </div>
        </div>

        {worker.bio && <p className="text-xs text-slate-600 line-clamp-2">{worker.bio}</p>}

        {worker.skills && worker.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {worker.skills.slice(0, 4).map((s) => (
              <span
                key={s.id}
                className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium"
              >
                {s.name}
              </span>
            ))}
          </div>
        )}

        {worker.match && worker.match.reasons.length > 0 && (
          <div className="p-2.5 rounded-lg bg-indigo-50/60 border border-indigo-100 text-[11px] text-indigo-800 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Job Fit ({worker.match.score}%)</span>
              {worker.match.factors && worker.match.factors.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowFactors((s) => !s)}
                  className="text-indigo-700 underline font-medium"
                >
                  {showFactors ? 'Hide factors' : 'Inspect factors'}
                </button>
              )}
            </div>
            <div>{worker.match.reasons[0]}</div>
            {showFactors && worker.match.factors && (
              <div className="pt-1.5 mt-1.5 border-t border-indigo-200/70 space-y-1">
                {worker.match.factors.map((f) => (
                  <div key={f.factor} className="flex justify-between gap-2 text-[10px]">
                    <span className="capitalize font-medium">
                      {f.factor} ({f.earned}/{f.max}):
                    </span>
                    <span className="text-right text-slate-700">{f.explanation}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link
            to={`/w/${worker.workerCode}`}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            View Profile
          </Link>
          <Link
            to={`/w/${worker.workerCode}/portfolio`}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50"
          >
            Portfolio
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          {onToggleShortlist && (
            <button
              type="button"
              onClick={() => onToggleShortlist(worker.workerCode)}
              className={`p-1.5 rounded-lg border text-xs ${
                isShortlisted
                  ? 'bg-amber-50 border-amber-300 text-amber-700'
                  : 'border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
              title={isShortlisted ? 'Remove from shortlist' : 'Shortlist worker'}
              aria-label={isShortlisted ? 'Remove from shortlist' : 'Shortlist worker'}
            >
              <Bookmark className="w-4 h-4" />
            </button>
          )}
          {onToggleCompare && (
            <button
              type="button"
              onClick={() => onToggleCompare(worker.workerCode)}
              className={`p-1.5 rounded-lg border text-xs ${
                isCompared
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                  : 'border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
              title={isCompared ? 'Remove from compare' : 'Compare worker'}
              aria-label={isCompared ? 'Remove from compare' : 'Compare worker'}
            >
              <GitCompare className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
