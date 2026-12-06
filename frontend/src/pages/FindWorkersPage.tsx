import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Filter, GitCompare, LocateFixed, Search, Sparkles, X } from 'lucide-react';
import { ApiError, apiRequest } from '../api/client';
import { VoiceInputButton } from '../components/VoiceInputButton';
import { WorkerCard } from '../components/WorkerCard';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { SkillItem, WorkerSearchItem } from '../types';

const PROFESSIONS = [
  'Electrician',
  'Plumber',
  'Carpenter',
  'Mason',
  'Painter',
  'Welder',
  'Construction Labourer',
  'Furniture Craftsman',
  'Tile Installer',
];

export function FindWorkersPage() {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [nlQuery, setNlQuery] = useState('');
  const [nlStatus, setNlStatus] = useState('');
  const [nlWarnings, setNlWarnings] = useState<string[]>([]);
  const [parsingNl, setParsingNl] = useState(false);

  const [q, setQ] = useState('');
  const [profession, setProfession] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [stateFilter, setStateFilter] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [minExperience, setMinExperience] = useState('');
  const [availability, setAvailability] = useState('');
  const [hasPortfolio, setHasPortfolio] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [minRating, setMinRating] = useState('');
  const [sort, setSort] = useState('best_match');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [page, setPage] = useState(1);

  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [catalogSkills, setCatalogSkills] = useState<SkillItem[]>([]);
  const [workers, setWorkers] = useState<WorkerSearchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [shortlistedCodes, setShortlistedCodes] = useState<Set<string>>(new Set());
  const [compareCodes, setCompareCodes] = useState<string[]>([]);

  useEffect(() => {
    apiRequest<{ skills: SkillItem[] }>('/api/v1/skills')
      .then((res) => setCatalogSkills(res.skills))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.role === 'CUSTOMER') {
      apiRequest<{ items: Array<{ worker: { workerCode: string } }> }>('/api/v1/customers/me/shortlist')
        .then((res) => setShortlistedCodes(new Set(res.items.map((i) => i.worker.workerCode))))
        .catch(() => {});
    }
  }, [user]);

  const fetchWorkers = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (profession) params.set('profession', profession);
      if (selectedSkills.length > 0) params.set('skills', selectedSkills.join(','));
      if (stateFilter.trim()) params.set('state', stateFilter.trim());
      if (district.trim()) params.set('district', district.trim());
      if (city.trim()) params.set('city', city.trim());
      if (area.trim()) params.set('area', area.trim());
      if (minExperience) params.set('minExperience', minExperience);
      if (availability) params.set('availability', availability);
      if (hasPortfolio) params.set('hasPortfolio', 'true');
      if (verifiedOnly) params.set('verifiedOnly', 'true');
      if (minRating) params.set('minRating', minRating);
      if (userCoords) {
        params.set('lat', String(userCoords.lat));
        params.set('lng', String(userCoords.lng));
      }
      params.set('sort', sort);
      params.set('page', String(targetPage));
      params.set('limit', '9');

      const res = await apiRequest<{
        items: WorkerSearchItem[];
        pagination: { page: number; total: number; totalPages: number };
      }>(`/api/v1/workers/search?${params.toString()}`);

      setWorkers(res.items);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkers(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, sort, profession, availability, hasPortfolio, verifiedOnly, minRating, selectedSkills, userCoords]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Location detection is not supported in this browser.');
      return;
    }
    setDetectingLoc(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        setSort('nearest');
        setPage(1);
        try {
          const rev = await apiRequest<{ result: { city?: string } | null }>(
            `/api/v1/location/reverse?lat=${coords.lat}&lng=${coords.lng}`
          );
          if (rev.result?.city && !city) {
            setCity(rev.result.city);
          }
        } catch {
          // Best-effort reverse geocode; coordinates still power distance sorting
        } finally {
          setDetectingLoc(false);
        }
      },
      () => {
        setDetectingLoc(false);
        setError('Unable to read your location. You can still search by city or area.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchWorkers(1);
  };

  const clearFilters = () => {
    setQ('');
    setProfession('');
    setSelectedSkills([]);
    setStateFilter('');
    setDistrict('');
    setCity('');
    setArea('');
    setMinExperience('');
    setAvailability('');
    setHasPortfolio(false);
    setVerifiedOnly(false);
    setMinRating('');
    setSort('best_match');
    setPage(1);
  };

  const toggleSkill = (name: string) => {
    setPage(1);
    setSelectedSkills((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  };

  const handleToggleShortlist = async (workerCode: string) => {
    if (user?.role !== 'CUSTOMER') {
      navigate('/login');
      return;
    }
    try {
      if (shortlistedCodes.has(workerCode)) {
        await apiRequest(`/api/v1/customers/me/shortlist/${workerCode}`, { method: 'DELETE' });
        setShortlistedCodes((prev) => {
          const next = new Set(prev);
          next.delete(workerCode);
          return next;
        });
      } else {
        await apiRequest('/api/v1/customers/me/shortlist', {
          method: 'POST',
          body: JSON.stringify({ workerCode }),
        });
        setShortlistedCodes((prev) => new Set(prev).add(workerCode));
      }
    } catch {
      // ignore
    }
  };

  const handleToggleCompare = (workerCode: string) => {
    setCompareCodes((prev) => {
      if (prev.includes(workerCode)) return prev.filter((c) => c !== workerCode);
      if (prev.length >= 3) return prev;
      return [...prev, workerCode];
    });
  };

  const handleParseNaturalSearch = async () => {
    if (!nlQuery.trim()) return;
    setParsingNl(true);
    setNlStatus('');
    setNlWarnings([]);
    try {
      const res = await apiRequest<{
        filters: {
          profession?: string;
          skills?: string[];
          city?: string;
          area?: string;
          availability?: string;
        };
        mode: 'ai' | 'deterministic';
        warnings: string[];
      }>('/api/v1/ai/parse-search', {
        method: 'POST',
        body: JSON.stringify({ query: nlQuery }),
      });

      if (res.filters.profession) setProfession(res.filters.profession);
      if (res.filters.skills && res.filters.skills.length > 0) {
        setSelectedSkills(res.filters.skills);
      }
      if (res.filters.city) setCity(res.filters.city);
      if (res.filters.area) setArea(res.filters.area);
      if (res.filters.availability) setAvailability(res.filters.availability);

      setNlStatus(
        `Filters extracted (${res.mode} mode). Review or adjust filters below, then click Search.`
      );
      setNlWarnings(res.warnings);
      setPage(1);
    } catch (err) {
      setNlStatus(err instanceof ApiError ? err.message : 'Unable to parse search');
    } finally {
      setParsingNl(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-indigo-700 text-white shadow-sm">
        <div className="grid lg:grid-cols-12 items-center">
          <div className="relative z-10 p-6 sm:p-8 lg:col-span-8">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t('findWorkersTitle')}
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-indigo-100 max-w-2xl">
              Search verified profiles, inspect before-and-after portfolios, and compare workers
              transparently.
            </p>
          </div>
          <div className="hidden lg:block lg:col-span-4 relative h-40">
            <img
              src="/images/hero-workers.jpg"
              alt="Indian skilled workers"
              loading="lazy"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-700 via-indigo-700/40 to-transparent" />
          </div>
        </div>
      </section>

      <div className="flex justify-end lg:hidden">
        <button
          type="button"
          onClick={() => setShowFiltersMobile((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium"
        >
          <Filter className="w-4 h-4" />
          {showFiltersMobile ? 'Hide Filters' : 'Show Filters'}
        </button>
      </div>

      <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-indigo-900">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            Smart Natural-Language &amp; Voice Search Assistant
          </div>
          <VoiceInputButton language={lang} onTranscript={(text) => setNlQuery(text)} />
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={nlQuery}
            onChange={(e) => setNlQuery(e.target.value)}
            placeholder={t('smartSearchPlaceholder')}
            className="flex-1 px-3 py-2 bg-white border border-indigo-200 rounded-lg text-sm"
          />
          <button
            type="button"
            disabled={parsingNl || nlQuery.trim().length < 3}
            onClick={handleParseNaturalSearch}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {parsingNl ? 'Extracting...' : t('parseFilters')}
          </button>
        </div>
        {nlStatus && <div className="text-xs text-indigo-800">{nlStatus}</div>}
        {nlWarnings.map((w, i) => (
          <div key={i} className="text-xs text-amber-700">
            Note: {w}
          </div>
        ))}
      </div>

      <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by profession, skill, name, or city (e.g. Electrician, Wiring, Hyderabad)..."
            className="w-full h-11 pl-10 pr-9 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {q && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQ('');
                setPage(1);
              }}
              className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="h-11 px-6 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
        >
          Search Workers
        </button>
      </form>

      <div className="flex flex-col lg:flex-row gap-6">
        <aside
          className={`lg:w-72 shrink-0 space-y-5 bg-white border border-slate-200 rounded-xl p-5 h-fit ${
            showFiltersMobile ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Filters</h2>
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs text-indigo-600 font-medium hover:underline"
            >
              Clear all
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              Profession
            </label>
            <select
              value={profession}
              onChange={(e) => {
                setProfession(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="">All Professions</option>
              {PROFESSIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Location
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City (e.g. Hyderabad)"
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Locality / Area"
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="District"
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              placeholder="State"
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
            <button
              type="button"
              onClick={() => {
                setPage(1);
                fetchWorkers(1);
              }}
              className="w-full py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
            >
              Apply Location &amp; Experience
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              Min Experience (Years)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              value={minExperience}
              onChange={(e) => setMinExperience(e.target.value)}
              placeholder="e.g. 3"
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              Availability
            </label>
            <select
              value={availability}
              onChange={(e) => {
                setAvailability(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="">Any Status</option>
              <option value="AVAILABLE">Available Now</option>
              <option value="BUSY">Currently Busy</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              Min Customer Rating
            </label>
            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="">Any Rating</option>
              <option value="4">4+ Stars</option>
              <option value="3">3+ Stars</option>
            </select>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={hasPortfolio}
                onChange={(e) => {
                  setHasPortfolio(e.target.checked);
                  setPage(1);
                }}
              />
              <span>Has Portfolio Projects</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => {
                  setVerifiedOnly(e.target.checked);
                  setPage(1);
                }}
              />
              <span>Platform Verified Only</span>
            </label>
          </div>

          {catalogSkills.length > 0 && (
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                Skills
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                {catalogSkills.slice(0, 12).map((s) => {
                  const active = selectedSkills.includes(s.name);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleSkill(s.name)}
                      className={`px-2.5 py-1 rounded-full text-xs border ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>

        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 bg-white border border-slate-200 rounded-xl px-4 py-3">
            <div className="text-sm text-slate-600">
              Showing <span className="font-semibold text-slate-900">{total}</span> worker(s)
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={detectingLoc}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                {detectingLoc ? 'Locating...' : t('useMyLocation')}
              </button>
              <span className="text-slate-500">Sort by:</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-sm"
              >
                <option value="best_match">Best Match</option>
                {userCoords && <option value="nearest">{t('nearest')}</option>}
                <option value="experience">Most Experienced</option>
                <option value="rating">Highest Customer Rating</option>
                <option value="recent">Recently Updated</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-10 bg-white border border-slate-200 rounded-xl text-center text-slate-500">
              Searching workers...
            </div>
          ) : workers.length === 0 ? (
            <div className="p-10 bg-white border border-slate-200 rounded-xl text-center">
              <h3 className="font-semibold text-slate-900">No matching workers found</h3>
              <p className="text-sm text-slate-500 mt-1">
                Try clearing some filters or searching a broader city/profession.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {workers.map((w) => (
                <WorkerCard
                  key={w.workerCode}
                  worker={w}
                  isShortlisted={shortlistedCodes.has(w.workerCode)}
                  isCompared={compareCodes.includes(w.workerCode)}
                  onToggleShortlist={handleToggleShortlist}
                  onToggleCompare={handleToggleCompare}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {compareCodes.length > 0 && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center justify-between gap-4 z-40">
          <div className="text-sm">
            <strong>{compareCodes.length}</strong>/3 workers selected for comparison
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareCodes([])}
              className="px-2.5 py-1 rounded text-xs text-slate-300 hover:text-white"
            >
              Clear
            </button>
            <Link
              to={`/workers/compare?codes=${encodeURIComponent(compareCodes.join(','))}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500 text-white text-xs font-medium hover:bg-indigo-400"
            >
              <GitCompare className="w-3.5 h-3.5" />
              Compare Now
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
