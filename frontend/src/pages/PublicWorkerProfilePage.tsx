import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Award,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  QrCode,
  Star,
  User,
} from 'lucide-react';
import { ApiError, apiRequest } from '../api/client';
import { AvailabilityBadge, VerificationBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { PublicWorkerProfile } from '../types';

export function PublicWorkerProfilePage({ overrideCode }: { overrideCode?: string }) {
  const params = useParams<{ workerCode: string }>();
  const workerCode = overrideCode || params.workerCode;
  const { user } = useAuth();

  const [profile, setProfile] = useState<PublicWorkerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isShortlisted, setIsShortlisted] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const [showEnquiry, setShowEnquiry] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [workLocation, setWorkLocation] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [contactConsent, setContactConsent] = useState(true);
  const [enquiryStatus, setEnquiryStatus] = useState('');
  const [enquiryError, setEnquiryError] = useState('');

  useEffect(() => {
    if (!workerCode) return;
    setLoading(true);
    setError('');
    apiRequest<PublicWorkerProfile>(`/api/v1/workers/${encodeURIComponent(workerCode)}/public`)
      .then((data) => setProfile(data))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Unable to load profile'))
      .finally(() => setLoading(false));

    if (user?.role === 'CUSTOMER') {
      apiRequest<{ items: Array<{ worker: { workerCode: string } }> }>('/api/v1/customers/me/shortlist')
        .then((res) =>
          setIsShortlisted(res.items.some((i) => i.worker.workerCode === workerCode))
        )
        .catch(() => {});
    }
  }, [workerCode, user]);

  const handleToggleShortlist = async () => {
    if (!workerCode || user?.role !== 'CUSTOMER') return;
    if (isShortlisted) {
      await apiRequest(`/api/v1/customers/me/shortlist/${workerCode}`, { method: 'DELETE' });
      setIsShortlisted(false);
    } else {
      await apiRequest('/api/v1/customers/me/shortlist', {
        method: 'POST',
        body: JSON.stringify({ workerCode }),
      });
      setIsShortlisted(true);
    }
  };

  const handleSendEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workerCode) return;
    setEnquiryError('');
    setEnquiryStatus('');
    try {
      await apiRequest('/api/v1/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          workerCode,
          subject,
          message,
          workLocation,
          preferredDate,
          contactConsent,
        }),
      });
      setEnquiryStatus('Enquiry sent! The worker has been notified.');
      setSubject('');
      setMessage('');
    } catch (err) {
      setEnquiryError(err instanceof ApiError ? err.message : 'Failed to send enquiry');
    }
  };

  if (loading) {
    return <div className="max-w-4xl mx-auto p-6 text-slate-500">Loading public profile...</div>;
  }

  if (error || !profile) {
    return (
      <div className="max-w-2xl mx-auto p-6 mt-8 bg-white border border-slate-200 rounded-xl text-center">
        <h2 className="text-lg font-semibold text-slate-900">Profile Unavailable</h2>
        <p className="text-sm text-slate-600 mt-1">{error || 'Worker profile not found.'}</p>
      </div>
    );
  }

  const locationText = [
    profile.location.area,
    profile.location.district,
    profile.location.city,
    profile.location.state,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {!overrideCode && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/workers"
            className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Worker Search
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQr((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <QrCode className="w-4 h-4" />
              {showQr ? 'Hide QR' : 'QR Profile'}
            </button>
            {user?.role === 'CUSTOMER' && (
              <>
                <button
                  type="button"
                  onClick={handleToggleShortlist}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium ${
                    isShortlisted
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className="w-4 h-4" />
                  {isShortlisted ? 'Shortlisted' : 'Shortlist Worker'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEnquiry((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
                >
                  <MessageSquare className="w-4 h-4" />
                  Send Work Enquiry
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {showQr && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-5">
          <QRCodeSVG value={`${window.location.origin}/w/${profile.workerCode}`} size={110} />
          <div className="text-sm">
            <div className="font-semibold text-slate-900">Shareable Worker QR</div>
            <div className="text-xs text-slate-500 mt-1 font-mono">
              {window.location.origin}/w/{profile.workerCode}
            </div>
          </div>
        </div>
      )}

      {showEnquiry && user?.role === 'CUSTOMER' && (
        <form
          onSubmit={handleSendEnquiry}
          className="bg-white border border-indigo-200 rounded-2xl p-6 space-y-4 shadow-sm"
        >
          <h2 className="font-semibold text-slate-900">Send Work Enquiry to {profile.fullName}</h2>
          {enquiryError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {enquiryError}
            </div>
          )}
          {enquiryStatus && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
              {enquiryStatus}
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (e.g. House Wiring Repair)"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={workLocation}
              onChange={(e) => setWorkLocation(e.target.value)}
              placeholder="Work Area / City"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <input
            type="text"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            placeholder="Preferred Date (optional)"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <textarea
            rows={3}
            required
            minLength={10}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe the work requirement..."
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              required
              checked={contactConsent}
              onChange={(e) => setContactConsent(e.target.checked)}
            />
            <span>I consent to share this enquiry with the worker through KAAM-SETU.</span>
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            Submit Enquiry
          </button>
        </form>
      )}

      {profile.isSample && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-800">
          <strong>Sample Demonstration Profile:</strong> This record is seeded for demonstration and
          does not represent a real verified worker.
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between">
          <div className="flex items-center gap-4">
            {profile.profilePhotoUrl ? (
              <img
                src={profile.profilePhotoUrl}
                alt={profile.fullName}
                className="w-20 h-20 rounded-2xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <User className="w-9 h-9" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900">{profile.fullName}</h1>
                <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-xs font-semibold">
                  {profile.workerCode}
                </span>
              </div>
              <p className="text-base font-medium text-indigo-700 mt-0.5">{profile.profession}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <AvailabilityBadge status={profile.availability.status} />
                <VerificationBadge status={profile.verification.status} />
                {profile.badges &&
                  profile.badges.map((b) => (
                    <span
                      key={b.id}
                      title={b.description}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold"
                    >
                      {b.label}
                    </span>
                  ))}
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center min-w-[130px]">
            <div className="text-xs text-slate-500 uppercase font-semibold">KaamScore</div>
            <div className="text-2xl font-bold text-indigo-700">{profile.kaamScore}/100</div>
            <div className="text-xs text-slate-500 mt-0.5">
              {profile.completedJobsCount} confirmed jobs
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500 mt-4">{profile.verification.provenanceNote}</p>

        <div className="grid sm:grid-cols-3 gap-4 mt-5 pt-5 border-t border-slate-200 text-sm">
          <div className="flex items-start gap-2 text-slate-700">
            <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <div className="font-medium">{locationText || profile.location.city}</div>
              <div className="text-xs text-slate-500">
                Service radius: {profile.location.serviceRadiusKm} km
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2 text-slate-700">
            <Briefcase className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <div className="font-medium">{profile.experienceYears} years experience</div>
              <div className="text-xs text-slate-500">
                {profile.availability.preferredWorkingHours}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2 text-slate-700">
            <Star className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            <div>
              <div className="font-medium">
                {profile.averageRating !== null
                  ? `${profile.averageRating} / 5 (${profile.reviewCount} reviews)`
                  : 'No customer reviews yet'}
              </div>
              <div className="text-xs text-slate-500">Customer-confirmed feedback</div>
            </div>
          </div>
        </div>

        {profile.bio && (
          <div className="mt-5 pt-5 border-t border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900 mb-1">About</h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {profile.bio}
            </p>
          </div>
        )}

        {(profile.contact.phone || profile.contact.email) && (
          <div className="mt-5 pt-5 border-t border-slate-200 flex flex-wrap gap-4 text-sm">
            {profile.contact.phone && (
              <div className="inline-flex items-center gap-1.5 text-slate-700">
                <Phone className="w-4 h-4 text-indigo-600" />
                <span>{profile.contact.phone}</span>
              </div>
            )}
            {profile.contact.email && (
              <div className="inline-flex items-center gap-1.5 text-slate-700">
                <Mail className="w-4 h-4 text-indigo-600" />
                <span>{profile.contact.email}</span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <Award className="w-5 h-5 text-indigo-600" />
          Skills &amp; Specializations
        </h2>
        {profile.skills.length === 0 && profile.specializations.length === 0 ? (
          <p className="text-sm text-slate-500 mt-2">No skills listed yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2 mt-3">
            {profile.skills.map((s) => (
              <span
                key={s.id}
                className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-100"
              >
                {s.name}
                {s.yearsUsed ? ` (${s.yearsUsed}y)` : ''}
              </span>
            ))}
            {profile.specializations.map((spec) => (
              <span
                key={spec}
                className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
              >
                {spec}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Work Portfolio</h2>
        {profile.portfolioProjects.length === 0 ? (
          <p className="text-sm text-slate-500">No portfolio projects uploaded yet.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {profile.portfolioProjects.map((proj) => (
              <div
                key={proj.id}
                className="border border-slate-200 rounded-xl p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{proj.title}</h3>
                    <p className="text-xs text-indigo-600 font-medium">{proj.category}</p>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                    {proj.provenance === 'CUSTOMER_CONFIRMED'
                      ? 'Customer Confirmed'
                      : 'Self-Reported'}
                  </span>
                </div>
                <p className="text-sm text-slate-600 line-clamp-3">{proj.description}</p>
                {proj.media.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {proj.media.slice(0, 4).map((m) => (
                      <div key={m.id} className="relative rounded-lg overflow-hidden border border-slate-200">
                        <img
                          src={m.imageUrl}
                          alt={m.caption || proj.title}
                          className="w-full h-28 object-cover"
                        />
                        {m.stage !== 'GENERAL' && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-900/75 text-white">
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

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-3">Customer Reviews</h2>
        {profile.reviews.length === 0 ? (
          <p className="text-sm text-slate-500">No genuine customer reviews yet.</p>
        ) : (
          <div className="space-y-3">
            {profile.reviews.map((rev) => (
              <div key={rev.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-900">{rev.customerName}</span>
                  <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    {rev.rating}/5
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
