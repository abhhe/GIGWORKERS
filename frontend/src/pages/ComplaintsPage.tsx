import React, { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '../api/client';

interface MyComplaint {
  id: string;
  category: string;
  reason: string;
  description: string;
  status: string;
  resolutionNotes: string | null;
  createdAt: string;
}

export function ComplaintsPage() {
  const [items, setItems] = useState<MyComplaint[]>([]);
  const [category, setCategory] = useState('GENERAL');
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = () => {
    apiRequest<{ items: MyComplaint[] }>('/api/v1/complaints/me')
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load complaints'));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiRequest('/api/v1/complaints', {
        method: 'POST',
        body: JSON.stringify({ category, reason, description }),
      });
      setReason('');
      setDescription('');
      setSuccess('Complaint submitted for administrator review.');
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit complaint');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Support &amp; Complaints</h1>
        <p className="text-sm text-slate-500">
          Report issues related to jobs, payments, or profile safety.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <h2 className="font-semibold text-slate-900">Submit a New Complaint</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
          >
            <option value="GENERAL">General Issue</option>
            <option value="PAYMENT">Payment Dispute</option>
            <option value="BEHAVIOUR">Conduct / Behaviour</option>
            <option value="FAKE_PROFILE">Fake Profile</option>
            <option value="SAFETY">Safety Concern</option>
          </select>
          <input
            type="text"
            required
            minLength={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Brief subject / reason"
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <textarea
          rows={3}
          required
          minLength={10}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe what happened..."
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <button
          type="submit"
          className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          Submit Complaint
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="font-semibold text-slate-900">My Submitted Complaints ({items.length})</h2>
        {items.length === 0 ? (
          <p className="text-sm text-slate-500">No complaints submitted.</p>
        ) : (
          items.map((c) => (
            <div key={c.id} className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-900 text-sm">{c.reason}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-xs font-medium">
                  {c.status}
                </span>
              </div>
              <p className="text-sm text-slate-600">{c.description}</p>
              {c.resolutionNotes && (
                <p className="text-xs text-emerald-700 mt-1">
                  <strong>Resolution:</strong> {c.resolutionNotes}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
