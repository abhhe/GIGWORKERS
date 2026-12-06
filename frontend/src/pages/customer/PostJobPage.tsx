import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Camera, Sparkles } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { CustomerLayout } from '../../components/CustomerLayout';
import { JobItem } from '../../types';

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

export function PostJobPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const isEdit = Boolean(jobId);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [tradeCategory, setTradeCategory] = useState('Electrician');
  const [skillsText, setSkillsText] = useState('');
  const [description, setDescription] = useState('');
  const [stateName, setStateName] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [workType, setWorkType] = useState<'ONE_TIME' | 'DAILY' | 'CONTRACT' | 'LONG_TERM'>(
    'ONE_TIME'
  );
  const [budgetType, setBudgetType] = useState<'FIXED' | 'DAILY' | 'HOURLY' | 'NEGOTIABLE'>(
    'FIXED'
  );
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [expectedStartDate, setExpectedStartDate] = useState('');
  const [expectedDuration, setExpectedDuration] = useState('');
  const [workersRequired, setWorkersRequired] = useState(1);
  const [minExperienceYears, setMinExperienceYears] = useState(0);
  const [urgency, setUrgency] = useState<'IMMEDIATE' | 'NORMAL' | 'FLEXIBLE'>('NORMAL');

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [rawRequirements, setRawRequirements] = useState('');
  const [aiConsent, setAiConsent] = useState(false);
  const [aiDraft, setAiDraft] = useState<{
    suggestedDescription: string;
    originalDescription: string;
    mode: string;
  } | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);

  const [issuePhoto, setIssuePhoto] = useState<File | null>(null);
  const [issueNote, setIssueNote] = useState('');
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [photoAiStatus, setPhotoAiStatus] = useState('');

  const handleAnalyzePhoto = async () => {
    if (!issuePhoto) return;
    setAnalyzingPhoto(true);
    setError('');
    setPhotoAiStatus('');
    try {
      const form = new FormData();
      form.append('image', issuePhoto);
      if (issueNote.trim()) form.append('note', issueNote.trim());
      const data = await apiRequest<{
        title?: string;
        tradeCategory?: string;
        urgency?: 'IMMEDIATE' | 'NORMAL' | 'FLEXIBLE';
        requiredSkills?: string[];
        description?: string;
        budgetMin?: number;
        budgetMax?: number;
        mode: string;
      }>('/api/v1/ai/analyze-issue', {
        method: 'POST',
        body: form,
      });
      if (data.title) setTitle(data.title);
      if (data.tradeCategory && OCCUPATIONS.includes(data.tradeCategory)) {
        setTradeCategory(data.tradeCategory);
      }
      if (data.urgency) setUrgency(data.urgency);
      if (Array.isArray(data.requiredSkills) && data.requiredSkills.length > 0) {
        setSkillsText(data.requiredSkills.join(', '));
      }
      if (data.description) setDescription(data.description);
      if (data.budgetMin) setBudgetMin(String(data.budgetMin));
      if (data.budgetMax) setBudgetMax(String(data.budgetMax));
      setPhotoAiStatus(`Pre-filled job draft from photo (${data.mode} mode). Please review all fields before posting.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze photo');
    } finally {
      setAnalyzingPhoto(false);
    }
  };

  useEffect(() => {
    if (!jobId) return;
    apiRequest<{ job: JobItem }>(`/api/v1/jobs/${jobId}`)
      .then(({ job }) => {
        setTitle(job.title);
        setTradeCategory(job.tradeCategory);
        setSkillsText(job.requiredSkills.map((s) => s.name).join(', '));
        setDescription(job.description);
        setStateName(job.state);
        setDistrict(job.district);
        setCity(job.city);
        setArea(job.area);
        setWorkType(job.workType);
        setBudgetType(job.budgetType);
        setBudgetMin(job.budgetMin !== null ? String(job.budgetMin) : '');
        setBudgetMax(job.budgetMax !== null ? String(job.budgetMax) : '');
        setExpectedStartDate(job.expectedStartDate);
        setExpectedDuration(job.expectedDuration);
        setWorkersRequired(job.workersRequired);
        setMinExperienceYears(job.minExperienceYears);
        setUrgency(job.urgency);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load job'))
      .finally(() => setLoading(false));
  }, [jobId]);

  const submitJob = async (status: 'OPEN' | 'DRAFT') => {
    setSaving(true);
    setError('');
    try {
      const requiredSkills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        title,
        tradeCategory,
        requiredSkills,
        description,
        state: stateName,
        district,
        city,
        area,
        workType,
        budgetType,
        budgetMin: budgetMin ? Number(budgetMin) : null,
        budgetMax: budgetMax ? Number(budgetMax) : null,
        expectedStartDate,
        expectedDuration,
        workersRequired: Number(workersRequired),
        minExperienceYears: Number(minExperienceYears),
        urgency,
        status,
      };

      if (isEdit && jobId) {
        await apiRequest(`/api/v1/jobs/${jobId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/v1/jobs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      navigate('/customer/jobs');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save job');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitJob('OPEN');
  };

  const handleGenerateJobDesc = async () => {
    if (!title.trim() || !city.trim() || !rawRequirements.trim() || !aiConsent) return;
    setGeneratingAi(true);
    setError('');
    try {
      const res = await apiRequest<{
        suggestedDescription: string;
        originalDescription: string;
        mode: string;
      }>('/api/v1/ai/job-description', {
        method: 'POST',
        body: JSON.stringify({
          title,
          tradeCategory,
          city,
          workType,
          rawRequirements,
          consentConfirmed: true,
        }),
      });
      setAiDraft(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate job description');
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <CustomerLayout
      title={isEdit ? 'Edit Job Requirement' : 'Post a Job'}
      subtitle="Describe your work requirement clearly to attract the right skilled workers."
    >
      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-3xl"
        >
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}

          {!isEdit && (
            <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-indigo-950">
                <Camera className="w-4 h-4 text-indigo-600" />
                Optional: Snap a Site Photo to Auto-Fill Job Details
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setIssuePhoto(e.target.files?.[0] ?? null)}
                  className="text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:text-white file:text-xs file:font-semibold hover:file:bg-indigo-700"
                />
                <input
                  type="text"
                  value={issueNote}
                  onChange={(e) => setIssueNote(e.target.value)}
                  placeholder="Optional note (e.g. leaking kitchen sink)"
                  className="px-3 py-1.5 bg-white border border-indigo-200 rounded-lg text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleAnalyzePhoto}
                  disabled={!issuePhoto || analyzingPhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {analyzingPhoto ? 'Analyzing Photo...' : 'Draft Job from Photo'}
                </button>
                {photoAiStatus && <span className="text-xs text-indigo-800">{photoAiStatus}</span>}
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Job Title</label>
              <input
                type="text"
                required
                minLength={4}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Need Electrician for 2BHK Rewiring"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Profession Required
              </label>
              <select
                value={tradeCategory}
                onChange={(e) => setTradeCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {OCCUPATIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Required Skills (comma-separated)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="e.g. House Wiring, MCB & Distribution Panel"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Detailed Job Description
            </label>
            <textarea
              rows={4}
              required
              minLength={15}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Scope of work, site details, tools/materials expectations..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-3">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-indigo-900">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              AI Job Description Assistant (preserves your exact requirements)
            </div>
            <input
              type="text"
              value={rawRequirements}
              onChange={(e) => setRawRequirements(e.target.value)}
              placeholder="Briefly list requirements (e.g. Install 4 ceiling fans and check 2 switches)"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={aiConsent}
                onChange={(e) => setAiConsent(e.target.checked)}
              />
              <span>I consent to drafting a description from these supplied requirements.</span>
            </label>
            <button
              type="button"
              disabled={generatingAi || !title.trim() || !city.trim() || !rawRequirements.trim() || !aiConsent}
              onClick={handleGenerateJobDesc}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {generatingAi ? 'Drafting...' : 'Draft Job Description'}
            </button>
            {aiDraft && (
              <div className="p-3 rounded-lg bg-white border border-indigo-200 space-y-2 text-xs">
                <div className="font-semibold text-indigo-700">Draft ({aiDraft.mode} mode):</div>
                <p className="text-slate-800">{aiDraft.suggestedDescription}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDescription(aiDraft.suggestedDescription);
                      setAiDraft(null);
                    }}
                    className="px-3 py-1 rounded bg-emerald-600 text-white font-medium"
                  >
                    Approve &amp; Use Description
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDescription(aiDraft.originalDescription);
                      setAiDraft(null);
                    }}
                    className="px-3 py-1 rounded border border-slate-300 text-slate-700"
                  >
                    Restore Original
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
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
              <label className="block text-sm font-medium text-slate-700 mb-1">District</label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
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
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Work Type</label>
              <select
                value={workType}
                onChange={(e) =>
                  setWorkType(
                    e.target.value as 'ONE_TIME' | 'DAILY' | 'CONTRACT' | 'LONG_TERM'
                  )
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="ONE_TIME">One-Time Project</option>
                <option value="DAILY">Daily Work</option>
                <option value="CONTRACT">Contract Work</option>
                <option value="LONG_TERM">Long-Term Employment</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Budget Type</label>
              <select
                value={budgetType}
                onChange={(e) =>
                  setBudgetType(
                    e.target.value as 'FIXED' | 'DAILY' | 'HOURLY' | 'NEGOTIABLE'
                  )
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="FIXED">Fixed</option>
                <option value="DAILY">Daily</option>
                <option value="HOURLY">Hourly</option>
                <option value="NEGOTIABLE">Negotiable</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Urgency</label>
              <select
                value={urgency}
                onChange={(e) =>
                  setUrgency(e.target.value as 'IMMEDIATE' | 'NORMAL' | 'FLEXIBLE')
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="NORMAL">Normal</option>
                <option value="IMMEDIATE">Immediate</option>
                <option value="FLEXIBLE">Flexible</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Min Budget</label>
              <input
                type="number"
                min={0}
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Max Budget</label>
              <input
                type="number"
                min={0}
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Workers Needed
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={workersRequired}
                onChange={(e) => setWorkersRequired(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Min Exp (Years)
              </label>
              <input
                type="number"
                min={0}
                value={minExperienceYears}
                onChange={(e) => setMinExperienceYears(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Expected Start Date
              </label>
              <input
                type="text"
                value={expectedStartDate}
                onChange={(e) => setExpectedStartDate(e.target.value)}
                placeholder="e.g. Next Monday / 15 Dec"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Expected Duration
              </label>
              <input
                type="text"
                value={expectedDuration}
                onChange={(e) => setExpectedDuration(e.target.value)}
                placeholder="e.g. 5 days"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Publish Job'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => submitJob('DRAFT')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
            >
              Save as Draft
            </button>
          </div>
        </form>
      )}
    </CustomerLayout>
  );
}
