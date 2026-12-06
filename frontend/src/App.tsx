import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const FindWorkersPage = lazy(() =>
  import('./pages/FindWorkersPage').then((m) => ({ default: m.FindWorkersPage }))
);
const FindJobsPage = lazy(() =>
  import('./pages/FindJobsPage').then((m) => ({ default: m.FindJobsPage }))
);
const JobDetailPage = lazy(() =>
  import('./pages/JobDetailPage').then((m) => ({ default: m.JobDetailPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const CompareWorkersPage = lazy(() =>
  import('./pages/CompareWorkersPage').then((m) => ({ default: m.CompareWorkersPage }))
);
const PublicWorkerProfilePage = lazy(() =>
  import('./pages/PublicWorkerProfilePage').then((m) => ({ default: m.PublicWorkerProfilePage }))
);
const WorkerPortfolioViewPage = lazy(() =>
  import('./pages/WorkerPortfolioViewPage').then((m) => ({ default: m.WorkerPortfolioViewPage }))
);
const ComplaintsPage = lazy(() =>
  import('./pages/ComplaintsPage').then((m) => ({ default: m.ComplaintsPage }))
);

const WorkerDashboardPage = lazy(() =>
  import('./pages/worker/WorkerDashboardPage').then((m) => ({ default: m.WorkerDashboardPage }))
);
const MyProfilePage = lazy(() =>
  import('./pages/worker/MyProfilePage').then((m) => ({ default: m.MyProfilePage }))
);
const EditProfilePage = lazy(() =>
  import('./pages/worker/EditProfilePage').then((m) => ({ default: m.EditProfilePage }))
);
const ManageSkillsPage = lazy(() =>
  import('./pages/worker/ManageSkillsPage').then((m) => ({ default: m.ManageSkillsPage }))
);
const SkillAssessmentPage = lazy(() =>
  import('./pages/worker/SkillAssessmentPage').then((m) => ({ default: m.SkillAssessmentPage }))
);
const MyPortfolioPage = lazy(() =>
  import('./pages/worker/MyPortfolioPage').then((m) => ({ default: m.MyPortfolioPage }))
);
const ProjectFormPage = lazy(() =>
  import('./pages/worker/ProjectFormPage').then((m) => ({ default: m.ProjectFormPage }))
);
const ProjectDetailsPage = lazy(() =>
  import('./pages/worker/ProjectDetailsPage').then((m) => ({ default: m.ProjectDetailsPage }))
);
const PublicProfilePreviewPage = lazy(() =>
  import('./pages/worker/PublicProfilePreviewPage').then((m) => ({
    default: m.PublicProfilePreviewPage,
  }))
);
const DigitalIdCardPage = lazy(() =>
  import('./pages/worker/DigitalIdCardPage').then((m) => ({ default: m.DigitalIdCardPage }))
);
const AccountSettingsPage = lazy(() =>
  import('./pages/worker/AccountSettingsPage').then((m) => ({ default: m.AccountSettingsPage }))
);
const WorkerApplicationsPage = lazy(() =>
  import('./pages/worker/WorkerApplicationsPage').then((m) => ({
    default: m.WorkerApplicationsPage,
  }))
);

const CustomerDashboardPage = lazy(() =>
  import('./pages/customer/CustomerDashboardPage').then((m) => ({
    default: m.CustomerDashboardPage,
  }))
);
const CustomerProfilePage = lazy(() =>
  import('./pages/customer/CustomerProfilePage').then((m) => ({ default: m.CustomerProfilePage }))
);
const EditCustomerProfilePage = lazy(() =>
  import('./pages/customer/EditCustomerProfilePage').then((m) => ({
    default: m.EditCustomerProfilePage,
  }))
);
const ShortlistedWorkersPage = lazy(() =>
  import('./pages/customer/ShortlistedWorkersPage').then((m) => ({
    default: m.ShortlistedWorkersPage,
  }))
);
const CustomerEnquiriesPage = lazy(() =>
  import('./pages/customer/CustomerEnquiriesPage').then((m) => ({
    default: m.CustomerEnquiriesPage,
  }))
);
const CustomerSettingsPage = lazy(() =>
  import('./pages/customer/CustomerSettingsPage').then((m) => ({
    default: m.CustomerSettingsPage,
  }))
);
const CustomerJobsPage = lazy(() =>
  import('./pages/customer/CustomerJobsPage').then((m) => ({ default: m.CustomerJobsPage }))
);
const PostJobPage = lazy(() =>
  import('./pages/customer/PostJobPage').then((m) => ({ default: m.PostJobPage }))
);
const CustomerJobApplicationsPage = lazy(() =>
  import('./pages/customer/CustomerJobApplicationsPage').then((m) => ({
    default: m.CustomerJobApplicationsPage,
  }))
);
const CustomerHiringsPage = lazy(() =>
  import('./pages/customer/CustomerHiringsPage').then((m) => ({ default: m.CustomerHiringsPage }))
);

const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminVerificationsPage = lazy(() =>
  import('./pages/admin/AdminVerificationsPage').then((m) => ({
    default: m.AdminVerificationsPage,
  }))
);
const AdminComplaintsPage = lazy(() =>
  import('./pages/admin/AdminComplaintsPage').then((m) => ({ default: m.AdminComplaintsPage }))
);
const AdminModerationPage = lazy(() =>
  import('./pages/admin/AdminModerationPage').then((m) => ({ default: m.AdminModerationPage }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminAuditLogsPage = lazy(() =>
  import('./pages/admin/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage }))
);

export function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <div className="min-h-screen flex flex-col bg-slate-50">
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-indigo-600 focus:text-white focus:text-sm focus:font-semibold"
            >
              Skip to main content
            </a>
            <Navbar />
            <div id="main-content" className="flex-1" tabIndex={-1}>
              <Suspense
                fallback={
                  <div className="p-8 text-center text-sm text-slate-500" role="status">
                    Loading page...
                  </div>
                }
              >
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/workers" element={<FindWorkersPage />} />
                  <Route path="/jobs" element={<FindJobsPage />} />
                  <Route path="/jobs/:jobId" element={<JobDetailPage />} />
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/workers/compare" element={<CompareWorkersPage />} />
                  <Route path="/w/:workerCode" element={<PublicWorkerProfilePage />} />
                  <Route path="/w/:workerCode/portfolio" element={<WorkerPortfolioViewPage />} />

                  <Route
                    path="/customer/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/profile"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/profile/edit"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <EditCustomerProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/shortlist"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <ShortlistedWorkersPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/enquiries"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerEnquiriesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/settings"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerSettingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/jobs"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerJobsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/jobs/new"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <PostJobPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/jobs/:jobId/edit"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <PostJobPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/jobs/:jobId/applications"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerJobApplicationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customer/hirings"
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER']}>
                        <CustomerHiringsPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/worker/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <WorkerDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/profile"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <MyProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/profile/edit"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <EditProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/skills"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <ManageSkillsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/assessment"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <SkillAssessmentPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/portfolio"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <MyPortfolioPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/portfolio/new"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <ProjectFormPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/portfolio/:projectId"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <ProjectDetailsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/portfolio/:projectId/edit"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <ProjectFormPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/preview"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <PublicProfilePreviewPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/id-card"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <DigitalIdCardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/settings"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <AccountSettingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/worker/applications"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER']}>
                        <WorkerApplicationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/complaints"
                    element={
                      <ProtectedRoute allowedRoles={['WORKER', 'CUSTOMER']}>
                        <ComplaintsPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/verifications"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminVerificationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/complaints"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminComplaintsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/moderation"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminModerationPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/users"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminUsersPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/audit-logs"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminAuditLogsPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </div>
            <Footer />
          </div>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}

export default App;
