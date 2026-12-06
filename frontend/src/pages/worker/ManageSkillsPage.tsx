import React, { useEffect, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { WorkerLayout } from '../../components/WorkerLayout';
import { SkillItem } from '../../types';

export function ManageSkillsPage() {
  const [mySkills, setMySkills] = useState<SkillItem[]>([]);
  const [catalog, setCatalog] = useState<SkillItem[]>([]);
  const [query, setQuery] = useState('');
  const [customSkillName, setCustomSkillName] = useState('');
  const [yearsUsed, setYearsUsed] = useState(1);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    try {
      const [mine, all] = await Promise.all([
        apiRequest<{ items: SkillItem[] }>('/api/v1/workers/me/skills'),
        apiRequest<{ skills: SkillItem[] }>('/api/v1/skills'),
      ]);
      setMySkills(mine.items);
      setCatalog(all.skills);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load skills');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addSkill = async (payload: { skillId?: string; name?: string }) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest('/api/v1/workers/me/skills', {
        method: 'POST',
        body: JSON.stringify({ ...payload, yearsUsed: Number(yearsUsed) }),
      });
      setCustomSkillName('');
      setSuccess('Skill added.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add skill');
    }
  };

  const removeSkill = async (skillId: string) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/v1/workers/me/skills/${skillId}`, { method: 'DELETE' });
      setSuccess('Skill removed.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove skill');
    }
  };

  const mySkillIds = new Set(mySkills.map((s) => s.id));
  const filteredCatalog = catalog.filter(
    (s) =>
      !mySkillIds.has(s.id) &&
      (s.name.toLowerCase().includes(query.toLowerCase()) ||
        s.category.toLowerCase().includes(query.toLowerCase()))
  );

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSkillName.trim()) return;
    await addSkill({ name: customSkillName.trim() });
  };

  return (
    <WorkerLayout
      title="Manage Skills"
      subtitle="Add your core trade skills and years of experience."
    >
      <div className="space-y-6">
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

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="font-semibold text-slate-900 mb-3">My Active Skills ({mySkills.length})</h2>
          {mySkills.length === 0 ? (
            <p className="text-sm text-slate-500">
              No skills added yet. Choose from suggested skills below or add a custom skill.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {mySkills.map((s) => (
                <div
                  key={s.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-800 text-sm border border-indigo-200"
                >
                  <span>
                    {s.name} ({s.yearsUsed ?? 0}y)
                  </span>
                  <button
                    type="button"
                    onClick={() => removeSkill(s.id)}
                    className="text-indigo-500 hover:text-rose-600"
                    aria-label={`Remove ${s.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="font-semibold text-slate-900">Add a Custom Skill</h2>
          <form onSubmit={handleCustomSubmit} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={customSkillName}
              onChange={(e) => setCustomSkillName(e.target.value)}
              placeholder="e.g. Solar Inverter Wiring"
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="number"
              min={0}
              max={60}
              value={yearsUsed}
              onChange={(e) => setYearsUsed(Number(e.target.value))}
              className="w-28 px-3 py-2 border border-slate-300 rounded-lg text-sm"
              title="Years of experience"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" />
              Add Skill
            </button>
          </form>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-semibold text-slate-900">Suggested &amp; Available Skills</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search skills..."
                className="pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm w-full sm:w-64"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {filteredCatalog.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => addSkill({ skillId: s.id })}
                className="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-left"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">{s.name}</div>
                  <div className="text-xs text-slate-500">{s.category}</div>
                </div>
                <Plus className="w-4 h-4 text-indigo-600 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </WorkerLayout>
  );
}
