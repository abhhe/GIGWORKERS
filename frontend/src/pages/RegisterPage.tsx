import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { ApiError, apiRequest } from '../api/client';
import { VoiceInputButton } from '../components/VoiceInputButton';
import { useAuth } from '../context/AuthContext';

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

export function RegisterPage() {
  const { registerWorker, registerCustomer } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<'WORKER' | 'CUSTOMER'>('WORKER');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [profession, setProfession] = useState('Electrician');
  const [customerType, setCustomerType] = useState<'INDIVIDUAL' | 'CONTRACTOR' | 'BUSINESS'>(
    'INDIVIDUAL'
  );
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceStatus, setVoiceStatus] = useState('');
  const [parsingVoice, setParsingVoice] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleVoiceParse = async () => {
    const clean = voiceTranscript.trim();
    if (clean.length < 3) return;
    setParsingVoice(true);
    setVoiceStatus('');
    try {
      const res = await apiRequest<{
        suggestions: {
          fullName?: string;
          phone?: string;
          profession?: string;
          experienceYears?: number;
          city?: string;
          area?: string;
        };
        mode: string;
      }>('/api/v1/ai/register-voice-parse', {
        method: 'POST',
        body: JSON.stringify({ transcript: clean, language: preferredLanguage }),
      });
      const s = res.suggestions;
      if (s.fullName && !fullName) setFullName(s.fullName);
      if (s.phone && !phone) setPhone(s.phone);
      if (s.profession && OCCUPATIONS.includes(s.profession)) setProfession(s.profession);
      if (s.experienceYears !== undefined) setExperienceYears(s.experienceYears);
      if (s.city) setCity(s.city);
      if (s.area) setArea(s.area);
      setVoiceStatus('Form fields updated from your voice input. Please review before submitting.');
    } catch {
      setVoiceStatus('Could not parse automatically. Please review and fill the fields below.');
    } finally {
      setParsingVoice(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (role === 'WORKER') {
        await registerWorker({
          fullName,
          email: email || undefined,
          phone: phone || undefined,
          password,
          profession,
          city,
          area,
          experienceYears: Number(experienceYears),
          preferredLanguage,
        });
        navigate('/worker/dashboard');
      } else {
        await registerCustomer({
          fullName,
          email: email || undefined,
          phone: phone || undefined,
          password,
          customerType,
          city,
          area,
        });
        navigate('/customer/dashboard');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Create your KAAM-SETU account</h1>
        <p className="text-sm text-slate-500 mt-1">
          Choose whether you are registering as a skilled worker or a customer.
        </p>

        <div className="grid grid-cols-2 gap-2 mt-5 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setRole('WORKER')}
            className={`py-2 rounded-md text-sm font-medium ${
              role === 'WORKER' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            Skilled Worker
          </button>
          <button
            type="button"
            onClick={() => setRole('CUSTOMER')}
            className={`py-2 rounded-md text-sm font-medium ${
              role === 'CUSTOMER' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            Customer / Contractor
          </button>
        </div>

        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {role === 'WORKER' && (
          <div className="mt-5 p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-indigo-900">
                  Voice Registration for Labour / Workers
                </div>
                <p className="text-[11px] text-indigo-700">
                  Speak your name, trade, experience, city &amp; phone (e.g. &ldquo;My name is Suresh, Electrician, 5 years in Hyderabad, 9876543210&rdquo;).
                </p>
              </div>
              <VoiceInputButton
                language={
                  preferredLanguage === 'hi' || preferredLanguage === 'te' ? preferredLanguage : 'en'
                }
                onTranscript={(text) =>
                  setVoiceTranscript((prev) => (prev ? `${prev} ${text}` : text))
                }
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                aria-label="Voice registration transcript"
                value={voiceTranscript}
                onChange={(e) => setVoiceTranscript(e.target.value)}
                placeholder="Spoken text appears here (editable)..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs"
              />
              <button
                type="button"
                disabled={parsingVoice || voiceTranscript.trim().length < 3}
                onClick={handleVoiceParse}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {parsingVoice ? 'Filling...' : 'Auto-Fill Form'}
              </button>
            </div>
            {voiceStatus && (
              <p role="status" className="text-[11px] text-indigo-800 font-medium">
                {voiceStatus}
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="reg-fullname" className="block text-sm font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              id="reg-fullname"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 mb-1">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Optional if phone provided"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700 mb-1">
                Phone
              </label>
              <input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit number"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700 mb-1">
              Password (min 8 chars, letters + numbers)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          {role === 'WORKER' ? (
            <>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-profession" className="block text-sm font-medium text-slate-700 mb-1">
                    Primary Profession
                  </label>
                  <select
                    id="reg-profession"
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {OCCUPATIONS.map((occ) => (
                      <option key={occ} value={occ}>
                        {occ}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reg-experience" className="block text-sm font-medium text-slate-700 mb-1">
                    Experience (Years)
                  </label>
                  <input
                    id="reg-experience"
                    type="number"
                    min={0}
                    max={60}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="reg-language" className="block text-sm font-medium text-slate-700 mb-1">
                  Preferred Language
                </label>
                <select
                  id="reg-language"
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
            </>
          ) : (
            <div>
              <label htmlFor="reg-customer-type" className="block text-sm font-medium text-slate-700 mb-1">
                Customer Type
              </label>
              <select
                id="reg-customer-type"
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
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-city" className="block text-sm font-medium text-slate-700 mb-1">
                City
              </label>
              <input
                id="reg-city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-area" className="block text-sm font-medium text-slate-700 mb-1">
                Area / Locality
              </label>
              <input
                id="reg-area"
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-600 font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
