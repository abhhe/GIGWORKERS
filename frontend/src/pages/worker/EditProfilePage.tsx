import React, { useEffect, useState } from 'react';
import { Sparkles, Upload } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { VoiceInputButton } from '../../components/VoiceInputButton';
import { WorkerLayout } from '../../components/WorkerLayout';
import { useAuth } from '../../context/AuthContext';
import { User, WorkerProfile } from '../../types';

const OCCUPATIONS = [
  'Electrician',
  'Plumber',
  'Carpenter',
  'Mason',
  'Painter',
  'Welder',
  'Construction Labourer',
  'Furniture Craftsman',
  'Tile Installer',
  'Other Skilled Professional',
];

export function EditProfilePage() {
  const { refreshMe } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [fullName, setFullName] = useState('');
  const [profession, setProfession] = useState('Electrician');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [bio, setBio] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [previousExperience, setPreviousExperience] = useState('');
  const [certifications, setCertifications] = useState('');
  const [specializationsText, setSpecializationsText] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [area, setArea] = useState('');
  const [stateName, setStateName] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [detectingCoords, setDetectingCoords] = useState(false);
  const [serviceRadiusKm, setServiceRadiusKm] = useState(15);
  const [availabilityStatus, setAvailabilityStatus] = useState<'AVAILABLE' | 'BUSY' | 'UNAVAILABLE'>(
    'AVAILABLE'
  );
  const [preferredWorkingHours, setPreferredWorkingHours] = useState('');
  const [preferredEmploymentType, setPreferredEmploymentType] = useState<
    'DAILY_WAGE' | 'CONTRACT' | 'PROJECT_BASED' | 'FULL_TIME'
  >('DAILY_WAGE');
  const [dailyRateMin, setDailyRateMin] = useState('');
  const [dailyRateMax, setDailyRateMax] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceStatus, setVoiceStatus] = useState('');

  useEffect(() => {
    apiRequest<{ user: User; workerProfile: WorkerProfile }>('/api/v1/workers/me')
      .then(({ user, workerProfile }) => {
        setFullName(user.fullName);
        setProfession(workerProfile.profession);
        setPreferredLanguage(workerProfile.preferredLanguage);
        setBio(workerProfile.bio);
        setExperienceYears(workerProfile.experienceYears);
        setPreviousExperience(workerProfile.previousExperience);
        setCertifications(workerProfile.certifications);
        setSpecializationsText(workerProfile.specializations.join(', '));
        setCity(workerProfile.city);
        setDistrict(workerProfile.district);
        setArea(workerProfile.area);
        setStateName(workerProfile.state);
        setServiceRadiusKm(workerProfile.serviceRadiusKm);
        setAvailabilityStatus(workerProfile.availabilityStatus);
        setPreferredWorkingHours(workerProfile.preferredWorkingHours);
        setPreferredEmploymentType(workerProfile.preferredEmploymentType);
        setDailyRateMin(workerProfile.dailyRateMin !== null ? String(workerProfile.dailyRateMin) : '');
        setDailyRateMax(workerProfile.dailyRateMax !== null ? String(workerProfile.dailyRateMax) : '');
        setProfilePhotoUrl(workerProfile.profilePhotoUrl);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      formData.append('photo', file);
      const res = await apiRequest<{ profilePhotoUrl: string }>('/api/v1/workers/me/photo', {
        method: 'POST',
        body: formData,
      });
      setProfilePhotoUrl(res.profilePhotoUrl);
      setSuccess('Profile photograph updated.');
      await refreshMe();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Photo upload failed');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const specializations = specializationsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await apiRequest('/api/v1/workers/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          profession,
          preferredLanguage,
          bio,
          experienceYears: Number(experienceYears),
          previousExperience,
          certifications,
          specializations,
          city,
          district,
          area,
          state: stateName,
          latitude,
          longitude,
          serviceRadiusKm: Number(serviceRadiusKm),
          availabilityStatus,
          preferredWorkingHours,
          preferredEmploymentType,
          dailyRateMin: dailyRateMin ? Number(dailyRateMin) : null,
          dailyRateMax: dailyRateMax ? Number(dailyRateMax) : null,
        }),
      });
      await refreshMe();
      setSuccess('Profile saved successfully.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleExtractVoiceProfile = async () => {
    if (voiceTranscript.trim().length < 3) return;
    setVoiceStatus('Extracting...');
    try {
      const res = await apiRequest<{
        suggestions: {
          profession?: string;
          experienceYears?: number;
          city?: string;
          bioDraft?: string;
        };
        mode: string;
      }>('/api/v1/ai/voice-parse', {
        method: 'POST',
        body: JSON.stringify({ transcript: voiceTranscript, language: preferredLanguage }),
      });

      if (res.suggestions.profession) setProfession(res.suggestions.profession);
      if (res.suggestions.experienceYears !== undefined) {
        setExperienceYears(res.suggestions.experienceYears);
      }
      if (res.suggestions.city) setCity(res.suggestions.city);
      if (res.suggestions.bioDraft) setBio(res.suggestions.bioDraft);
      setVoiceStatus(
        `Suggestions applied (${res.mode} mode). Review the fields below and click Save Profile Changes.`
      );
    } catch (err) {
      setVoiceStatus(err instanceof ApiError ? err.message : 'Unable to extract fields');
    }
  };

  return (
    <WorkerLayout
      title="Edit Profile"
      subtitle="Update your personal, professional, location, and availability details."
    >
      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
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

          <div className="bg-indigo-50/50 border border-indigo-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-indigo-900">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Voice / Text Onboarding Assistant
              </div>
              <VoiceInputButton
                language={preferredLanguage === 'hi' ? 'hi' : 'en'}
                onTranscript={(text) => setVoiceTranscript(text)}
              />
            </div>
            <textarea
              rows={2}
              value={voiceTranscript}
              onChange={(e) => setVoiceTranscript(e.target.value)}
              placeholder='Speak or type: e.g. "I am an electrician in Hyderabad with 5 years experience in house wiring"'
              className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-lg text-sm"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={voiceTranscript.trim().length < 3}
                onClick={handleExtractVoiceProfile}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-50"
              >
                Extract Profile Suggestions
              </button>
              {voiceStatus && <span className="text-xs text-indigo-800">{voiceStatus}</span>}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-semibold text-slate-900 mb-3">Profile Photograph</h2>
            <div className="flex items-center gap-4">
              {profilePhotoUrl && (
                <img
                  src={profilePhotoUrl}
                  alt="Profile"
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                />
              )}
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                <Upload className="w-4 h-4" />
                {uploadingPhoto ? 'Uploading...' : 'Upload Photo (JPEG/PNG/WEBP, max 5MB)'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-semibold text-slate-900">Personal &amp; Professional Info</h2>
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
                  Primary Occupation
                </label>
                <select
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {OCCUPATIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Years of Experience
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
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

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Public Professional Description
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your work experience, tools, and strengths..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Specializations (comma-separated)
                </label>
                <input
                  type="text"
                  value={specializationsText}
                  onChange={(e) => setSpecializationsText(e.target.value)}
                  placeholder="e.g. Residential Wiring, Inverter Setup"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Certifications (if any)
                </label>
                <input
                  type="text"
                  value={certifications}
                  onChange={(e) => setCertifications(e.target.value)}
                  placeholder="e.g. ITI Electrician"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Previous Work Experience
              </label>
              <input
                type="text"
                value={previousExperience}
                onChange={(e) => setPreviousExperience(e.target.value)}
                placeholder="e.g. 4 years with Sri Sai Contractors"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-semibold text-slate-900">Location &amp; Availability</h2>
            <div className="grid sm:grid-cols-2 gap-4">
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
                  Service Radius (km)
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={serviceRadiusKm}
                  onChange={(e) => setServiceRadiusKm(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={detectingCoords}
                    onClick={() => {
                      if (!navigator.geolocation) {
                        setError('Geolocation is not supported in this browser.');
                        return;
                      }
                      setDetectingCoords(true);
                      navigator.geolocation.getCurrentPosition(
                        (pos) => {
                          setLatitude(Number(pos.coords.latitude.toFixed(6)));
                          setLongitude(Number(pos.coords.longitude.toFixed(6)));
                          setDetectingCoords(false);
                        },
                        () => {
                          setDetectingCoords(false);
                          setError('Unable to detect coordinates. You can still save city & area.');
                        },
                        { enableHighAccuracy: true, timeout: 10000 }
                      );
                    }}
                    className="px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-medium hover:bg-indigo-100 cursor-pointer disabled:opacity-50"
                  >
                    {detectingCoords ? 'Detecting...' : 'Detect My Coordinates'}
                  </button>
                  {latitude !== null && longitude !== null && (
                    <span className="text-[11px] text-emerald-700 font-medium">
                      Saved: {latitude.toFixed(4)}, {longitude.toFixed(4)}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Availability Status
                </label>
                <select
                  value={availabilityStatus}
                  onChange={(e) =>
                    setAvailabilityStatus(
                      e.target.value as 'AVAILABLE' | 'BUSY' | 'UNAVAILABLE'
                    )
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="AVAILABLE">Available for work</option>
                  <option value="BUSY">Currently busy</option>
                  <option value="UNAVAILABLE">Temporarily unavailable</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Preferred Working Hours
                </label>
                <input
                  type="text"
                  value={preferredWorkingHours}
                  onChange={(e) => setPreferredWorkingHours(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Preferred Employment Type
                </label>
                <select
                  value={preferredEmploymentType}
                  onChange={(e) =>
                    setPreferredEmploymentType(
                      e.target.value as
                        | 'DAILY_WAGE'
                        | 'CONTRACT'
                        | 'PROJECT_BASED'
                        | 'FULL_TIME'
                    )
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="DAILY_WAGE">Daily Wage</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="PROJECT_BASED">Project Based</option>
                  <option value="FULL_TIME">Full Time</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Min Daily Rate (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={dailyRateMin}
                  onChange={(e) => setDailyRateMin(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Max Daily Rate (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={dailyRateMax}
                  onChange={(e) => setDailyRateMax(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      )}
    </WorkerLayout>
  );
}
