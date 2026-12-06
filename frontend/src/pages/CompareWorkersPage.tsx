import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ApiError, apiRequest } from '../api/client';
import { AvailabilityBadge, VerificationBadge } from '../components/StatusBadge';
import { WorkerSearchItem } from '../types';

export function CompareWorkersPage() {
  const [searchParams] = useSearchParams();
  const codesParam = searchParams.get('codes') || '';
  const codes = codesParam
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 3);

  const [workers, setWorkers] = useState<WorkerSearchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (codes.length === 0) {
      setLoading(false);
      return;
    }
    apiRequest<{ items: WorkerSearchItem[] }>('/api/v1/workers/compare', {
      method: 'POST',
      body: JSON.stringify({ workerCodes: codes }),
    })
      .then((res) => setWorkers(res.items))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load comparison'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codesParam]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link
            to="/workers"
            className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline mb-1"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Worker Search
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Compare Workers</h1>
          <p className="text-sm text-slate-500">
            Transparent side-by-side comparison to help you choose the right professional.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-slate-500">
          Loading comparison...
        </div>
      ) : workers.length === 0 ? (
        <div className="p-8 bg-white border border-slate-200 rounded-xl text-center">
          <p className="text-slate-600">Select up to 3 workers from Find Workers to compare.</p>
          <Link
            to="/workers"
            className="inline-block mt-4 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
          >
            Browse Workers
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="p-4 font-semibold text-slate-600 w-44">Attribute</th>
                {workers.map((w) => (
                  <th key={w.workerCode} className="p-4 min-w-[220px]">
                    <div className="font-bold text-slate-900">{w.fullName}</div>
                    <div className="text-xs font-mono text-slate-500">{w.workerCode}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="p-4 font-medium text-slate-600">Profession</td>
                {workers.map((w) => (
                  <td key={w.workerCode} className="p-4 font-medium text-indigo-700">
                    {w.profession}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">Experience</td>
                {workers.map((w) => (
                  <td key={w.workerCode} className="p-4">
                    {w.experienceYears} years
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">Location</td>
                {workers.map((w) => (
                  <td key={w.workerCode} className="p-4">
                    {[w.location.area, w.location.city, w.location.state].filter(Boolean).join(', ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">Availability</td>
                {workers.map((w) => (
                  <td key={w.workerCode} className="p-4">
                    <AvailabilityBadge status={w.availabilityStatus} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">Verification</td>
                {workers.map((w) => (
                  <td key={w.workerCode} className="p-4">
                    <VerificationBadge status={w.verificationStatus} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">Portfolio Projects</td>
                {workers.map((w) => (
                  <td key={w.workerCode} className="p-4">
                    {w.portfolioCount} project(s)
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">Customer Rating</td>
                {workers.map((w) => (
                  <td key={w.workerCode} className="p-4">
                    {w.averageRating !== null
                      ? `${w.averageRating}/5 (${w.reviewCount} reviews)`
                      : 'No reviews yet'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">Skills</td>
                {workers.map((w) => (
                  <td key={w.workerCode} className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {w.skills.length > 0 ? (
                        w.skills.map((s) => (
                          <span
                            key={s.id}
                            className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs"
                          >
                            {s.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-400">None listed</span>
                      )}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-600">Profile</td>
                {workers.map((w) => (
                  <td key={w.workerCode} className="p-4">
                    <Link
                      to={`/w/${w.workerCode}`}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
                    >
                      View Full Profile
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
