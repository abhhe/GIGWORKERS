import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { AvailabilityBadge, VerificationBadge } from '../../components/StatusBadge';
import { WorkerLayout } from '../../components/WorkerLayout';
import { User as UserType, WorkerProfile } from '../../types';

export function MyProfilePage() {
  const [user, setUser] = useState<UserType | null>(null);
  const [profile, setProfile] = useState<WorkerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ user: UserType; workerProfile: WorkerProfile }>('/api/v1/workers/me')
      .then((res) => {
        setUser(res.user);
        setProfile(res.workerProfile);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <WorkerLayout
      title="My Profile"
      subtitle="Review your personal, professional, location, and contact details."
      actions={
        <Link
          to="/worker/profile/edit"
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          Edit Profile
        </Link>
      }
    >
      {loading && <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
          {error}
        </div>
      )}

      {user && profile && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
            {profile.profilePhotoUrl ? (
              <img
                src={profile.profilePhotoUrl}
                alt={user.fullName}
                className="w-20 h-20 rounded-2xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                <User className="w-9 h-9" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">{user.fullName}</h2>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-xs font-semibold">
                  {profile.workerCode}
                </span>
              </div>
              <p className="text-indigo-700 font-medium">{profile.profession}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                <AvailabilityBadge status={profile.availabilityStatus} />
                <VerificationBadge status={profile.verificationStatus} />
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-sm">
              <h3 className="font-semibold text-slate-900 text-base mb-2">Personal &amp; Bio</h3>
              <div>
                <span className="text-slate-500">Preferred Language:</span>{' '}
                <span className="font-medium uppercase">{profile.preferredLanguage}</span>
              </div>
              <div>
                <span className="text-slate-500">Description:</span>
                <p className="mt-1 text-slate-700">{profile.bio || 'Not added yet.'}</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-sm">
              <h3 className="font-semibold text-slate-900 text-base mb-2">Professional Details</h3>
              <div>
                <span className="text-slate-500">Experience:</span>{' '}
                <span className="font-medium">{profile.experienceYears} years</span>
              </div>
              <div>
                <span className="text-slate-500">Previous Experience:</span>{' '}
                <span className="font-medium">{profile.previousExperience || 'Not specified'}</span>
              </div>
              <div>
                <span className="text-slate-500">Certifications:</span>{' '}
                <span className="font-medium">{profile.certifications || 'None listed'}</span>
              </div>
              <div>
                <span className="text-slate-500">Specializations:</span>{' '}
                <span className="font-medium">
                  {profile.specializations.length > 0
                    ? profile.specializations.join(', ')
                    : 'None listed'}
                </span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-sm">
              <h3 className="font-semibold text-slate-900 text-base mb-2">Location &amp; Service</h3>
              <div>
                <span className="text-slate-500">City / Area:</span>{' '}
                <span className="font-medium">
                  {[profile.area, profile.district, profile.city, profile.state]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Service Radius:</span>{' '}
                <span className="font-medium">{profile.serviceRadiusKm} km</span>
              </div>
              <div>
                <span className="text-slate-500">Working Hours:</span>{' '}
                <span className="font-medium">{profile.preferredWorkingHours}</span>
              </div>
              <div>
                <span className="text-slate-500">Employment Type:</span>{' '}
                <span className="font-medium">{profile.preferredEmploymentType}</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-sm">
              <h3 className="font-semibold text-slate-900 text-base mb-2">Contact &amp; Privacy</h3>
              <div>
                <span className="text-slate-500">Email:</span>{' '}
                <span className="font-medium">{user.email || 'Not provided'}</span>{' '}
                <span className="text-xs text-slate-400">
                  ({profile.showEmailPublicly ? 'Public' : 'Hidden'})
                </span>
              </div>
              <div>
                <span className="text-slate-500">Phone:</span>{' '}
                <span className="font-medium">{user.phone || 'Not provided'}</span>{' '}
                <span className="text-xs text-slate-400">
                  ({profile.showPhonePublicly ? 'Public' : 'Hidden'})
                </span>
              </div>
              <div>
                <span className="text-slate-500">Location Visibility:</span>{' '}
                <span className="font-medium">{profile.publicLocationLevel}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </WorkerLayout>
  );
}
