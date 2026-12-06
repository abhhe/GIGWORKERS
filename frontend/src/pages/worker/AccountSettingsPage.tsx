import React, { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '../../api/client';
import { WorkerLayout } from '../../components/WorkerLayout';
import { useAuth } from '../../context/AuthContext';
import { WorkerProfile } from '../../types';

export function AccountSettingsPage() {
  const { refreshMe } = useAuth();
  const [isProfilePublic, setIsProfilePublic] = useState(true);
  const [showPhonePublicly, setShowPhonePublicly] = useState(false);
  const [showEmailPublicly, setShowEmailPublicly] = useState(false);
  const [publicLocationLevel, setPublicLocationLevel] = useState<'CITY_ONLY' | 'CITY_AREA'>(
    'CITY_AREA'
  );
  const [preferredLanguage, setPreferredLanguage] = useState('en');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [verifStatus, setVerifStatus] = useState('UNVERIFIED');
  const [docType, setDocType] = useState('Aadhaar (Masked)');
  const [docNotes, setDocNotes] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [submittingVerif, setSubmittingVerif] = useState(false);

  useEffect(() => {
    apiRequest<{ workerProfile: WorkerProfile }>('/api/v1/workers/me')
      .then(({ workerProfile }) => {
        setIsProfilePublic(workerProfile.isProfilePublic);
        setShowPhonePublicly(workerProfile.showPhonePublicly);
        setShowEmailPublicly(workerProfile.showEmailPublicly);
        setPublicLocationLevel(workerProfile.publicLocationLevel);
        setPreferredLanguage(workerProfile.preferredLanguage);
        setVerifStatus(workerProfile.verificationStatus);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load settings'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingVerif(true);
    setError('');
    setSuccess('');
    try {
      const formData = new FormData();
      formData.append('documentType', docType);
      formData.append('notes', docNotes);
      if (docFile) formData.append('document', docFile);

      await apiRequest('/api/v1/workers/me/verifications', {
        method: 'POST',
        body: formData,
      });
      setVerifStatus('PENDING');
      setDocNotes('');
      setDocFile(null);
      setSuccess('Verification request submitted for administrator review.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Verification submission failed');
    } finally {
      setSubmittingVerif(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await apiRequest('/api/v1/workers/me', {
        method: 'PUT',
        body: JSON.stringify({
          isProfilePublic,
          showPhonePublicly,
          showEmailPublicly,
          publicLocationLevel,
          preferredLanguage,
        }),
      });
      await refreshMe();
      setSuccess('Privacy and account settings saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkerLayout
      title="Account Settings & Privacy"
      subtitle="Control what customers see on your public KAAM-SETU profile."
    >
      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>
      ) : (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-2xl"
        >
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

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isProfilePublic}
              onChange={(e) => setIsProfilePublic(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <div>
              <div className="text-sm font-medium text-slate-900">Make my profile public</div>
              <div className="text-xs text-slate-500">
                When turned off, your QR code and public URL will not display your profile.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={showPhonePublicly}
              onChange={(e) => setShowPhonePublicly(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <div>
              <div className="text-sm font-medium text-slate-900">Show phone number publicly</div>
              <div className="text-xs text-slate-500">
                Allow customers viewing your public profile to see your phone number.
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={showEmailPublicly}
              onChange={(e) => setShowEmailPublicly(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <div>
              <div className="text-sm font-medium text-slate-900">Show email address publicly</div>
              <div className="text-xs text-slate-500">
                Allow customers viewing your public profile to see your email address.
              </div>
            </div>
          </label>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Public Location Detail Level
            </label>
            <select
              value={publicLocationLevel}
              onChange={(e) =>
                setPublicLocationLevel(e.target.value as 'CITY_ONLY' | 'CITY_AREA')
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="CITY_AREA">City, District &amp; Locality/Area</option>
              <option value="CITY_ONLY">City &amp; State Only (Hide Locality)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Preferred Language
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="te">Telugu</option>
              <option value="ta">Tamil</option>
              <option value="kn">Kannada</option>
              <option value="mr">Marathi</option>
              <option value="bn">Bengali</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      )}

      {!loading && (
        <form
          onSubmit={handleSubmitVerification}
          className="mt-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4 max-w-2xl"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Platform Verification Request</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
              Status: {verifStatus}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Uploaded verification documents are stored privately and visible only to authorized
            administrators. Document review confirms identity submission only, not trade skill.
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              placeholder="Document type (e.g. Aadhaar Masked, ITI Cert)"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setDocFile(e.target.files?.[0] || null)}
              className="text-xs text-slate-600"
            />
          </div>
          <input
            type="text"
            value={docNotes}
            onChange={(e) => setDocNotes(e.target.value)}
            placeholder="Optional notes for reviewer"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <button
            type="submit"
            disabled={submittingVerif}
            className="px-4 py-2 rounded-lg bg-slate-800 text-white text-sm font-medium hover:bg-slate-900 disabled:opacity-50"
          >
            {submittingVerif ? 'Submitting...' : 'Submit Verification Request'}
          </button>
        </form>
      )}
    </WorkerLayout>
  );
}
