import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(identifier, password);
      if (user.role === 'WORKER') {
        navigate('/worker/dashboard');
      } else if (user.role === 'CUSTOMER') {
        navigate('/customer/dashboard');
      } else if (user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden grid md:grid-cols-12">
        <div className="md:col-span-5 bg-indigo-700 text-white p-7 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
              <Briefcase className="w-3.5 h-3.5" />
              KAAM-SETU
            </div>
            <h2 className="text-2xl font-bold leading-snug">
              Har Hunar Ki Pehchaan. Har Worker Ko Kaam.
            </h2>
            <p className="text-sm text-indigo-100 leading-relaxed">
              Access your Digital Worker ID, manage your portfolio, or hire verified local tradespeople.
            </p>
          </div>
          <div className="space-y-2.5 text-xs text-indigo-100">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 text-indigo-200 shrink-0" />
              <span>Shareable QR Digital Worker Identity</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-200 shrink-0" />
              <span>Platform-reviewed verification &amp; real reviews</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-200 shrink-0" />
              <span>English, हिन्दी &amp; తెలుగు support</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">Sign in to KAAM-SETU</h1>
          <p className="text-sm text-slate-500 mt-1">Use your registered email or phone number.</p>

        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-identifier" className="block text-sm font-medium text-slate-700 mb-1">
              Email or Phone
            </label>
            <input
              id="login-identifier"
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. ramesh@example.com or 9876543210"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Quick Demo Accounts
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold text-slate-800 mb-0.5">Demo Labour / Worker</div>
              <div className="font-mono text-[11px] truncate">
                ramesh.electrician@demo.kaamsetu.local
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setIdentifier('ramesh.electrician@demo.kaamsetu.local');
                setPassword('DemoWorker123!');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 shrink-0 cursor-pointer"
            >
              Fill Worker
            </button>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold text-slate-800 mb-0.5">Demo Customer / Contractor</div>
              <div className="font-mono text-[11px] truncate">
                anita.contractor@demo.kaamsetu.local
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setIdentifier('anita.contractor@demo.kaamsetu.local');
                setPassword('DemoCustomer123!');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 shrink-0 cursor-pointer"
            >
              Fill Customer
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-slate-600">
          New to KAAM-SETU?{' '}
          <Link to="/register" className="text-indigo-600 font-semibold hover:underline">
            Create an account
          </Link>
        </p>
        </div>
      </div>
    </div>
  );
}
