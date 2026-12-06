import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, apiRequest } from '../../api/client';
import { CustomerLayout } from '../../components/CustomerLayout';
import { EnquiryItem } from '../../types';

export function CustomerEnquiriesPage() {
  const [items, setItems] = useState<EnquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ items: EnquiryItem[] }>('/api/v1/customers/me/enquiries')
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load enquiries'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <CustomerLayout
      title="Work Enquiries"
      subtitle="Track enquiries you have sent to skilled workers."
      actions={
        <Link
          to="/workers"
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          Find Workers
        </Link>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading enquiries...</div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No enquiries sent yet</h2>
          <p className="text-sm text-slate-500 mt-1">
            Open any worker profile to send a consent-controlled work enquiry.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((enq) => (
            <div key={enq.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900">{enq.subject}</h3>
                  <p className="text-xs text-indigo-700 font-medium">
                    To: {enq.worker.fullName} ({enq.worker.profession} • {enq.worker.workerCode})
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                  {enq.status}
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-3">{enq.message}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-3 border-t border-slate-100">
                <span>
                  {enq.workLocation ? `Location: ${enq.workLocation} • ` : ''}
                  Sent: {new Date(enq.createdAt).toLocaleDateString()}
                </span>
                <Link
                  to={`/w/${enq.worker.workerCode}`}
                  className="text-indigo-600 font-medium hover:underline"
                >
                  View Worker Profile
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}
