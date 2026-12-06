import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Sparkles, Trash2, Upload } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { WorkerLayout } from '../../components/WorkerLayout';
import { PortfolioProject, ProjectMedia } from '../../types';

export function ProjectFormPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const isEdit = Boolean(projectId);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Electrical');
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [location, setLocation] = useState('');
  const [completionDate, setCompletionDate] = useState('');
  const [duration, setDuration] = useState('');
  const [media, setMedia] = useState<ProjectMedia[]>([]);

  const [uploadStage, setUploadStage] = useState<'BEFORE' | 'AFTER' | 'GENERAL'>('AFTER');
  const [uploadCaption, setUploadCaption] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [workPerformed, setWorkPerformed] = useState('');
  const [materialsUsed, setMaterialsUsed] = useState('');
  const [aiConsent, setAiConsent] = useState(false);
  const [aiDraft, setAiDraft] = useState<{
    suggestedDescription: string;
    originalDescription: string;
    mode: string;
    disclaimer: string;
  } | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    apiRequest<{ project: PortfolioProject }>(`/api/v1/workers/me/projects/${projectId}`)
      .then(({ project }) => {
        setTitle(project.title);
        setCategory(project.category);
        setDescription(project.description);
        setSkillsText(project.skillsDemonstrated.join(', '));
        setLocation(project.location);
        setCompletionDate(project.completionDate);
        setDuration(project.duration);
        setMedia(project.media);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load project'))
      .finally(() => setLoading(false));
  }, [projectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    const skillsDemonstrated = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (isEdit && projectId) {
        await apiRequest(`/api/v1/workers/me/projects/${projectId}`, {
          method: 'PUT',
          body: JSON.stringify({
            title,
            category,
            description,
            skillsDemonstrated,
            location,
            completionDate,
            duration,
          }),
        });
        setSuccess('Project updated successfully.');
      } else {
        const res = await apiRequest<{ project: PortfolioProject }>(
          '/api/v1/workers/me/projects',
          {
            method: 'POST',
            body: JSON.stringify({
              title,
              category,
              description,
              skillsDemonstrated,
              location,
              completionDate,
              duration,
            }),
          }
        );
        navigate(`/worker/portfolio/${res.project.id}/edit`, { replace: true });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  const handleMediaUpload = async () => {
    if (!projectId || !selectedFiles || selectedFiles.length === 0) return;
    setUploading(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      Array.from(selectedFiles).forEach((f) => formData.append('images', f));
      formData.append('stage', uploadStage);
      formData.append('caption', uploadCaption);

      const res = await apiRequest<{ media: ProjectMedia[] }>(
        `/api/v1/workers/me/projects/${projectId}/media`,
        {
          method: 'POST',
          body: formData,
        }
      );
      setMedia((prev) => [...prev, ...res.media]);
      setSelectedFiles(null);
      setUploadCaption('');
      setSuccess('Photographs uploaded.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMedia = async (mediaId: string) => {
    if (!projectId) return;
    if (!window.confirm('Remove this photograph?')) return;
    try {
      await apiRequest(`/api/v1/workers/me/projects/${projectId}/media/${mediaId}`, {
        method: 'DELETE',
      });
      setMedia((prev) => prev.filter((m) => m.id !== mediaId));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete media');
    }
  };

  const handleGenerateAiDescription = async () => {
    if (!title.trim() || !workPerformed.trim() || !aiConsent) return;
    setGeneratingAi(true);
    setError('');
    try {
      const res = await apiRequest<{
        suggestedDescription: string;
        originalDescription: string;
        mode: string;
        disclaimer: string;
      }>('/api/v1/ai/portfolio-description', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          workPerformed,
          materialsUsed: materialsUsed || undefined,
          duration: duration || undefined,
          rawDescription: description || undefined,
          consentConfirmed: true,
        }),
      });
      setAiDraft(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate draft');
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <WorkerLayout
      title={isEdit ? 'Edit Project' : 'Add Portfolio Project'}
      subtitle={
        isEdit
          ? 'Update project details and upload Before/After photographs.'
          : 'Create a project entry, then upload your Before/After photos.'
      }
    >
      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading project...</div>
      ) : (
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

          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Project Title
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 3BHK House Rewiring & MCB Panel"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Work Category
                </label>
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. Electrical, Plumbing, Carpentry"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Project Description
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the work completed, materials used, and outcome..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-3">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-indigo-900">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Optional Description Assistant (uses only your supplied facts)
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={workPerformed}
                  onChange={(e) => setWorkPerformed(e.target.value)}
                  placeholder="Work performed (e.g. Installed 8-way MCB box & 3 room wiring)"
                  className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                />
                <input
                  type="text"
                  value={materialsUsed}
                  onChange={(e) => setMaterialsUsed(e.target.value)}
                  placeholder="Materials used (optional, e.g. Finolex 2.5mm wire)"
                  className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={aiConsent}
                  onChange={(e) => setAiConsent(e.target.checked)}
                />
                <span>
                  I confirm these facts are accurate and consent to generating a draft description.
                </span>
              </label>
              <button
                type="button"
                disabled={generatingAi || !title.trim() || !workPerformed.trim() || !aiConsent}
                onClick={handleGenerateAiDescription}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-50"
              >
                {generatingAi ? 'Generating Draft...' : 'Generate Draft Description'}
              </button>

              {aiDraft && (
                <div className="p-3 rounded-lg bg-white border border-indigo-200 space-y-2 text-xs">
                  <div className="font-semibold text-indigo-700">
                    Suggested Draft ({aiDraft.mode} mode):
                  </div>
                  <p className="text-slate-800">{aiDraft.suggestedDescription}</p>
                  <p className="text-slate-500">{aiDraft.disclaimer}</p>
                  <div className="flex gap-2 pt-1">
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
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Skills Demonstrated (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="e.g. House Wiring, MCB Panel"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Project Location (City/Area only)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Madhapur, Hyderabad"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Completion Date
                </label>
                <input
                  type="text"
                  value={completionDate}
                  onChange={(e) => setCompletionDate(e.target.value)}
                  placeholder="e.g. Nov 2026"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Project Duration
                </label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 4 days"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : isEdit ? 'Update Project' : 'Create Project & Add Photos'}
              </button>
            </div>
          </form>

          {isEdit && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="font-semibold text-slate-900">Project Photographs</h2>

              <div className="grid sm:grid-cols-3 gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Stage</label>
                  <select
                    value={uploadStage}
                    onChange={(e) =>
                      setUploadStage(e.target.value as 'BEFORE' | 'AFTER' | 'GENERAL')
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="BEFORE">Before Work</option>
                    <option value="AFTER">After Work</option>
                    <option value="GENERAL">General / Progress</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Caption</label>
                  <input
                    type="text"
                    value={uploadCaption}
                    onChange={(e) => setUploadCaption(e.target.value)}
                    placeholder="Optional caption"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Select Images or Videos (max 15MB each)
                  </label>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                    onChange={(e) => setSelectedFiles(e.target.files)}
                    className="w-full text-xs text-slate-600"
                  />
                </div>
                <div className="sm:col-span-3 flex justify-end">
                  <button
                    type="button"
                    disabled={uploading || !selectedFiles || selectedFiles.length === 0}
                    onClick={handleMediaUpload}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" />
                    {uploading ? 'Uploading...' : 'Upload Selected Photos'}
                  </button>
                </div>
              </div>

              {media.length === 0 ? (
                <p className="text-sm text-slate-500">No photos uploaded for this project yet.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {media.map((m) => (
                    <div
                      key={m.id}
                      className="border border-slate-200 rounded-lg overflow-hidden relative group"
                    >
                      {m.mediaType === 'VIDEO' ? (
                        <video
                          src={m.imageUrl}
                          controls
                          className="w-full h-36 object-cover bg-slate-900"
                        />
                      ) : (
                        <img
                          src={m.imageUrl}
                          alt={m.caption || 'Project photo'}
                          className="w-full h-36 object-cover"
                        />
                      )}
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900/75 text-white">
                        {m.stage}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteMedia(m.id)}
                        className="absolute top-2 right-2 p-1.5 rounded-md bg-white/90 text-rose-600 hover:bg-rose-50"
                        title="Delete photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      {m.caption && (
                        <div className="p-2 text-xs text-slate-600 truncate">{m.caption}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </WorkerLayout>
  );
}
