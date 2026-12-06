import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, MapPin } from 'lucide-react';
import { ApiError, apiRequest } from '../api/client';
import { PortfolioProject } from '../types';

export function WorkerPortfolioViewPage() {
  const { workerCode } = useParams<{ workerCode: string }>();
  const [data, setData] = useState<{
    workerCode: string;
    fullName: string;
    profession: string;
    items: PortfolioProject[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!workerCode) return;
    apiRequest<{
      workerCode: string;
      fullName: string;
      profession: string;
      items: PortfolioProject[];
    }>(`/api/v1/workers/${encodeURIComponent(workerCode)}/portfolio`)
      .then(setData)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Unable to load portfolio'))
      .finally(() => setLoading(false));
  }, [workerCode]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <Link
        to={`/w/${workerCode}`}
        className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Worker Profile
      </Link>

      {loading && <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
          {error}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{data.fullName} — Work Portfolio</h1>
            <p className="text-sm text-indigo-700 font-medium">
              {data.profession} • {data.workerCode}
            </p>
          </div>

          {data.items.length === 0 ? (
            <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-slate-500">
              No portfolio projects uploaded yet.
            </div>
          ) : (
            <div className="space-y-6">
              {data.items.map((proj) => (
                <div
                  key={proj.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">{proj.title}</h2>
                      <p className="text-xs font-medium text-indigo-600">{proj.category}</p>
                    </div>
                    <span className="text-xs px-2.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                      {proj.provenance === 'CUSTOMER_CONFIRMED'
                        ? 'Customer Confirmed'
                        : 'Self-Reported'}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 whitespace-pre-line">{proj.description}</p>

                  <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                    {proj.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {proj.location}
                      </span>
                    )}
                    {proj.completionDate && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> {proj.completionDate}
                      </span>
                    )}
                    {proj.duration && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {proj.duration}
                      </span>
                    )}
                  </div>

                  {proj.media.length > 0 && (
                    <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
                      {proj.media.map((m) => (
                        <div
                          key={m.id}
                          className="relative rounded-xl overflow-hidden border border-slate-200"
                        >
                          <img
                            src={m.imageUrl}
                            alt={m.caption || proj.title}
                            className="w-full h-44 object-cover"
                          />
                          {m.stage !== 'GENERAL' && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900/75 text-white">
                              {m.stage}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
