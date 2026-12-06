import { Link } from 'react-router-dom';
import { Briefcase, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-12 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2 font-bold text-slate-900 text-lg">
              <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                <Briefcase className="w-4 h-4" />
              </span>
              <span>KAAM-SETU</span>
            </Link>
            <p className="text-xs text-slate-500 leading-relaxed">
              Har Hunar Ki Pehchaan. Har Worker Ko Kaam. A digital identity, portfolio, and local
              employment ecosystem for India&apos;s skilled and semi-skilled workforce.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">
              For Workers
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/register" className="hover:text-indigo-600 transition-colors">
                  Create Worker Profile
                </Link>
              </li>
              <li>
                <Link to="/jobs" className="hover:text-indigo-600 transition-colors">
                  Find Work Opportunities
                </Link>
              </li>
              <li>
                <Link to="/worker/id-card" className="hover:text-indigo-600 transition-colors">
                  Digital Worker ID &amp; QR
                </Link>
              </li>
              <li>
                <Link to="/worker/assessment" className="hover:text-indigo-600 transition-colors">
                  Trade Skill Quiz
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">
              For Customers
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/workers" className="hover:text-indigo-600 transition-colors">
                  Find Skilled Workers
                </Link>
              </li>
              <li>
                <Link to="/customer/jobs/new" className="hover:text-indigo-600 transition-colors">
                  Post a Job Requirement
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-indigo-600 transition-colors">
                  Compare Workers
                </Link>
              </li>
              <li>
                <Link to="/complaints" className="hover:text-indigo-600 transition-colors">
                  Support &amp; Disputes
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Trust &amp; Accessibility
            </h3>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                Transparent Verification
              </div>
              <p className="leading-relaxed">
                Supports English, हिन्दी, and తెలుగు with voice input and audio read-aloud.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} KAAM-SETU Workforce Ecosystem.</span>
          <span>Built for India&apos;s Skilled &amp; Semi-Skilled Professionals.</span>
        </div>
      </div>
    </footer>
  );
}
