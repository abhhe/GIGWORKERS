import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { CustomerLayout } from '../../components/CustomerLayout';
import { useAuth } from '../../context/AuthContext';
import { CustomerProfile, User } from '../../types';

export function EditCustomerProfilePage() {
  const { refreshMe } = useAuth();
  const [fullName, setFullName] = useState('');
  const [customerType, setCustomerType] = useState<'INDIVIDUAL' | 'CONTRACTOR' | 'BUSINESS'>(
    'INDIVIDUAL'
  );
  const [stateName, setStateName] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    apiRequest<{ user: User; customerProfile: CustomerProfile }>('/api/v1/customers/me')
      .then(({ user, customerProfile }) => {
        setFullName(user.fullName);
        setCustomerType(customerProfile.customerType);
        setStateName(customerProfile.state);
        setDistrict(customerProfile.district);
        setCity(customerProfile.city);
        setArea(customerProfile.area);
        setPreferredLanguage(customerProfile.preferredLanguage);
        setProfilePhotoUrl(customerProfile.profilePhotoUrl);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSuccess('');
    try {
      const formData = new FormData();
      formData.append('photo', file);
      const res = await apiRequest<{ profilePhotoUrl: string }>('/api/v1/customers/me/photo', {
        method: 'POST',
        body: formData,
      });
      setProfilePhotoUrl(res.profilePhotoUrl);
      setSuccess('Profile photograph updated.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Photo upload failed');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await apiRequest('/api/v1/customers/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          customerType,
          state: stateName,
          district,
          city,
          area,
          preferredLanguage,
        }),
      });
      await refreshMe();
      setSuccess('Customer profile saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CustomerLayout title="Edit Customer Profile" subtitle="Update your details and service city.">
      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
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

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4">
            {profilePhotoUrl && (
              <img
                src={profilePhotoUrl}
                alt="Customer"
                className="w-16 h-16 rounded-xl object-cover border border-slate-200"
              />
            )}
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload Photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Customer Type
                </label>
                <select
                  value={customerType}
                  onChange={(e) =>
                    setCustomerType(e.target.value as 'INDIVIDUAL' | 'CONTRACTOR' | 'BUSINESS')
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="INDIVIDUAL">Individual</option>
                  <option value="CONTRACTOR">Contractor</option>
                  <option value="BUSINESS">Business</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">District</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Locality / Area
                </label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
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
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}
    </CustomerLayout>
  );
}
