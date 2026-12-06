import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User as UserIcon } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { CustomerLayout } from '../../components/CustomerLayout';
import { CustomerProfile, User } from '../../types';

export function CustomerProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ user: User; customerProfile: CustomerProfile }>('/api/v1/customers/me')
      .then((res) => {
        setUser(res.user);
        setProfile(res.customerProfile);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <CustomerLayout
      title="Customer Profile"
      subtitle="Your account, location, and contact preferences."
      actions={
        <Link
          to="/customer/profile/edit"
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
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex items-center gap-4">
            {profile.profilePhotoUrl ? (
              <img
                src={profile.profilePhotoUrl}
                alt={user.fullName}
                className="w-16 h-16 rounded-2xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                <UserIcon className="w-8 h-8" />
              </div>
            )}
            <div>
              <h2 className="text-xl font-bold text-slate-900">{user.fullName}</h2>
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">
                {profile.customerType}
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm pt-4 border-t border-slate-200">
            <div>
              <span className="text-slate-500">Email:</span>{' '}
              <span className="font-medium">{user.email || 'Not provided'}</span>
            </div>
            <div>
              <span className="text-slate-500">Phone:</span>{' '}
              <span className="font-medium">{user.phone || 'Not provided'}</span>
            </div>
            <div>
              <span className="text-slate-500">Location:</span>{' '}
              <span className="font-medium">
                {[profile.area, profile.district, profile.city, profile.state]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Preferred Language:</span>{' '}
              <span className="font-medium uppercase">{profile.preferredLanguage}</span>
            </div>
            <div>
              <span className="text-slate-500">Contact Preference:</span>{' '}
              <span className="font-medium">{profile.contactPreference}</span>
            </div>
          </div>
        </div>
      )}
    </CustomerLayout>
  );
}
