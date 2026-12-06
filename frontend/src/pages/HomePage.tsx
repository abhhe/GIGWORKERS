import { Link } from 'react-router-dom';
import { ArrowRight, Award, Briefcase, QrCode, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function HomePage() {
  const { user } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
      <section className="relative overflow-hidden rounded-2xl bg-indigo-700 text-white shadow-sm">
        <div className="grid lg:grid-cols-12 items-center">
          <div className="relative z-10 p-6 sm:p-10 lg:p-12 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-indigo-50 text-xs font-medium mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Digital Identity for India&apos;s Skilled Workforce
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-tight">
              Verified Work Portfolios &amp; Direct Hiring on KAAM-SETU
            </h1>
            <p className="mt-4 text-sm sm:text-base text-indigo-100 max-w-xl leading-relaxed">
              Showcase real completed projects with before-and-after photos, share a scannable QR
              Worker ID, and connect directly with customers and contractors.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              {user?.role === 'WORKER' ? (
                <Link
                  to="/worker/dashboard"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50 transition-colors"
                >
                  Open Worker Studio
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : user?.role === 'CUSTOMER' ? (
                <Link
                  to="/customer/dashboard"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50 transition-colors"
                >
                  Open Customer Hub
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50 transition-colors"
                  >
                    Get Started Free
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="px-5 py-2.5 rounded-xl bg-white/15 text-white border border-white/25 text-sm font-medium hover:bg-white/25 transition-colors"
                  >
                    Sign In
                  </Link>
                </>
              )}

              {user?.role !== 'CUSTOMER' && (
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-800/60 text-white border border-indigo-400/30 text-sm font-medium hover:bg-indigo-800 transition-colors"
                >
                  <Briefcase className="w-4 h-4" />
                  Browse Open Jobs
                </Link>
              )}
              {user?.role !== 'WORKER' && (
                <Link
                  to="/workers"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-800/60 text-white border border-indigo-400/30 text-sm font-medium hover:bg-indigo-800 transition-colors"
                >
                  <Search className="w-4 h-4" />
                  Find Workers
                </Link>
              )}
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-5 relative h-80">
            <img
              src="/images/hero-workers.jpg"
              alt="Indian skilled workers collaborating in a modern workshop"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-700 via-indigo-700/35 to-transparent" />
          </div>
        </div>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:border-indigo-200 transition-colors">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-4">
            <QrCode className="w-5 h-5" />
          </div>
          <h2 className="font-semibold text-slate-900">QR Worker ID</h2>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Unique Worker ID and printable card linking directly to your public profile.
          </p>
          <Link
            to="/w/KS-W-0001"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 mt-4 hover:underline"
          >
            View Sample ID (KS-W-0001) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:border-indigo-200 transition-colors">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-4">
            <Briefcase className="w-5 h-5" />
          </div>
          <h2 className="font-semibold text-slate-900">Before &amp; After Portfolio</h2>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Upload real project photos organized by work stage, category, and location.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:border-indigo-200 transition-colors">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-4">
            <Award className="w-5 h-5" />
          </div>
          <h2 className="font-semibold text-slate-900">Explainable Matching</h2>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Transparent skill, location, and experience matching without opaque black boxes.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:border-indigo-200 transition-colors">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-4">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="font-semibold text-slate-900">Privacy &amp; Trust Controls</h2>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Control phone, email, and locality visibility with consent-driven enquiries.
          </p>
        </div>
      </section>
    </div>
  );
}
