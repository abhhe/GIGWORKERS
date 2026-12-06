import { WorkerLayout } from '../../components/WorkerLayout';
import { useAuth } from '../../context/AuthContext';
import { PublicWorkerProfilePage } from '../PublicWorkerProfilePage';

export function PublicProfilePreviewPage() {
  const { workerProfile } = useAuth();

  return (
    <WorkerLayout
      title="Public Profile Preview"
      subtitle="This is how customers and contractors see your public KAAM-SETU identity."
    >
      {workerProfile ? (
        <div className="border border-slate-200 rounded-2xl bg-slate-50 overflow-hidden">
          <PublicWorkerProfilePage overrideCode={workerProfile.workerCode} />
        </div>
      ) : (
        <div className="p-6 bg-white rounded-xl border border-slate-200">
          Loading worker profile...
        </div>
      )}
    </WorkerLayout>
  );
}
