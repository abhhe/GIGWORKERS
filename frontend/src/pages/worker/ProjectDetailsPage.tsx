import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Clock, MapPin, Pencil } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { WorkerLayout } from '../../components/WorkerLayout';
import { PortfolioProject } from '../../types';

export function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<PortfolioProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!projectId) return;
    apiRequest<{ project: PortfolioProject }>(`/api/v1/workers/me/projects/${projectId}`)
      .then((res) => setProject(res.project))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load project'))
      .finally(() => setLoading(false));
  }, [projectId]);

  const beforePhotos = project?.media.filter((m) => m.stage === 'BEFORE') ?? [];
  const afterPhotos = project?.media.filter((m) => m.stage === 'AFTER') ?? [];
  const generalPhotos = project?.media.filter((m) => m.stage === 'GENERAL') ?? [];

  return (
    <WorkerLayout
      title={project ? project.title : 'Project Details'}
      subtitle={project ? project.category : undefined}
      actions={
        project && (
          <Link
            to={`/worker/portfolio/${project.id}/edit`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
          >
            <Pencil className="w-4 h-4" />
            Edit Project
          </Link>
        )
      }
    >
      {loading && <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
          {error}
        </div>
      )}

      {project && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap gap-4 text-xs text-slate-600">
              {project.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {project.location}
                </span>
              )}
              {project.completionDate && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {project.completionDate}
                </span>
              )}
              {project.duration && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {project.duration}
                </span>
              )}
            </div>

            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {project.description}
            </p>

            {project.skillsDemonstrated.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {project.skillsDemonstrated.map((s) => (
                  <span
                    key={s}
                    className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium"
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}

            <div className="text-xs text-slate-400 pt-2 border-t border-slate-100">
              Created: {new Date(project.createdAt).toLocaleString()} • Updated:{' '}
              {new Date(project.updatedAt).toLocaleString()}
            </div>
          </div>

          {(beforePhotos.length > 0 || afterPhotos.length > 0) && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-semibold text-slate-900 mb-4">Before &amp; After Comparison</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold uppercase text-slate-500 mb-2">Before</h3>
                  {beforePhotos.length === 0 ? (
                    <p className="text-sm text-slate-400">No &quot;Before&quot; photos uploaded.</p>
                  ) : (
                    <div className="space-y-3">
                      {beforePhotos.map((m) => (
                        <img
                          key={m.id}
                          src={m.imageUrl}
                          alt={m.caption || 'Before'}
                          className="w-full h-56 object-cover rounded-lg border border-slate-200"
                        />
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase text-slate-500 mb-2">After</h3>
                  {afterPhotos.length === 0 ? (
                    <p className="text-sm text-slate-400">No &quot;After&quot; photos uploaded.</p>
                  ) : (
                    <div className="space-y-3">
                      {afterPhotos.map((m) => (
                        <img
                          key={m.id}
                          src={m.imageUrl}
                          alt={m.caption || 'After'}
                          className="w-full h-56 object-cover rounded-lg border border-slate-200"
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {generalPhotos.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-semibold text-slate-900 mb-4">Additional Photographs</h2>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                {generalPhotos.map((m) =>
                  m.mediaType === 'VIDEO' ? (
                    <video
                      key={m.id}
                      src={m.imageUrl}
                      controls
                      className="w-full h-44 object-cover rounded-lg border border-slate-200 bg-slate-900"
                    />
                  ) : (
                    <img
                      key={m.id}
                      src={m.imageUrl}
                      alt={m.caption || 'Project'}
                      className="w-full h-44 object-cover rounded-lg border border-slate-200"
                    />
                  )
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </WorkerLayout>
  );
}
