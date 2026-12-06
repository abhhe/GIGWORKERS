import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { WorkerLayout } from '../../components/WorkerLayout';
import { PortfolioProject } from '../../types';

export function MyPortfolioPage() {
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const loadProjects = () => {
    setLoading(true);
    apiRequest<{ items: PortfolioProject[] }>('/api/v1/workers/me/projects')
      .then((res) => setProjects(res.items))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load portfolio'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleDelete = async (projectId: string, title: string) => {
    if (!window.confirm(`Delete project "${title}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await apiRequest(`/api/v1/workers/me/projects/${projectId}`, { method: 'DELETE' });
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete project');
    }
  };

  const categories = ['ALL', ...Array.from(new Set(projects.map((p) => p.category)))];
  const visible =
    categoryFilter === 'ALL' ? projects : projects.filter((p) => p.category === categoryFilter);

  return (
    <WorkerLayout
      title="My Portfolio"
      subtitle="Showcase completed work with before-and-after photographs."
      actions={
        <Link
          to="/worker/portfolio/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          Add Project
        </Link>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium border ${
                categoryFilter === cat
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading portfolio...</div>
      ) : visible.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No portfolio projects yet</h2>
          <p className="text-sm text-slate-500 mt-1">
            Add your first completed project to build trust with customers.
          </p>
          <Link
            to="/worker/portfolio/new"
            className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Add First Project
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {visible.map((project) => (
            <div
              key={project.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              {project.media[0] && (
                <img
                  src={project.media[0].imageUrl}
                  alt={project.title}
                  className="w-full h-44 object-cover border-b border-slate-200"
                />
              )}
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">{project.title}</h3>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                      {project.provenance === 'CUSTOMER_CONFIRMED'
                        ? 'Confirmed'
                        : 'Self-Reported'}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-indigo-600 mt-0.5">{project.category}</p>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-2">{project.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>{project.media.length} photo(s)</span>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/worker/portfolio/${project.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </Link>
                    <Link
                      to={`/worker/portfolio/${project.id}/edit`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(project.id, project.title)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </WorkerLayout>
  );
}
