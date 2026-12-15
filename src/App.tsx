/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, getRoleDashboardPath } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { NotificationProvider } from './context/NotificationContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { PublicOnlyRoute } from './routes/PublicOnlyRoute';
import { LoginPage } from './pages/LoginPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { HelpCenter } from './components/HelpCenter';
import { NotificationCenterPage } from './components/notifications/NotificationCenterPage';
import { ComplaintsManagementPage } from './components/complaints/ComplaintsManagementPage';

// Admin Interface
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminCentresPage } from './pages/admin/AdminCentresPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminStockPage } from './pages/admin/AdminStockPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminAuditPage } from './pages/admin/AdminAuditPage';

// Teacher Interface
import { TeacherLayout } from './pages/teacher/TeacherLayout';
import { TeacherOverviewPage } from './pages/teacher/TeacherOverviewPage';
import { TeacherStudentsPage } from './pages/teacher/TeacherStudentsPage';
import { TeacherAttendancePage } from './pages/teacher/TeacherAttendancePage';
import { TeacherStockPage } from './pages/teacher/TeacherStockPage';
import { TeacherPreparationPage } from './pages/teacher/TeacherPreparationPage';
import { TeacherDistributionPage } from './pages/teacher/TeacherDistributionPage';
import { TeacherCorrectionsPage } from './pages/teacher/TeacherCorrectionsPage';
import { TeacherNotificationsPage } from './pages/teacher/TeacherNotificationsPage';

// Parent Interface
import { ParentLayout } from './pages/parent/ParentLayout';
import { ParentOverviewPage } from './pages/parent/ParentOverviewPage';
import { ParentChildPage } from './pages/parent/ParentChildPage';
import { ParentAttendancePage } from './pages/parent/ParentAttendancePage';
import { ParentDistributionsPage } from './pages/parent/ParentDistributionsPage';
import { ParentNutritionPage } from './pages/parent/ParentNutritionPage';
import { ParentNotificationsPage } from './pages/parent/ParentNotificationsPage';

// Officer Interface
import { OfficerLayout } from './pages/officer/OfficerLayout';
import { OfficerOverviewPage } from './pages/officer/OfficerOverviewPage';
import { OfficerCentresPage } from './pages/officer/OfficerCentresPage';
import { OfficerAnomaliesPage } from './pages/officer/OfficerAnomaliesPage';
import { OfficerReportsPage } from './pages/officer/OfficerReportsPage';

const RootRedirect: React.FC = () => {
  const { authStatus, userProfile } = useAuth();
  const { t } = useLanguage();

  if (authStatus === 'loading') {
    return (
      <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center p-6">
        <div className="w-11 h-11 border-4 border-emerald-700 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-bold text-stone-800">{t('auth.verifyingProfile')}</p>
      </div>
    );
  }

  if (authStatus === 'authenticated' && userProfile?.active) {
    return <Navigate to={getRoleDashboardPath(userProfile.role)} replace />;
  }

  if (
    authStatus === 'unauthorized_unknown' ||
    authStatus === 'unauthorized_inactive' ||
    authStatus === 'unauthorized_unverified'
  ) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Navigate to="/login" replace />;
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* Public Authentication Route */}
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Independent Admin Interface */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminOverviewPage />} />
          <Route path="centres" element={<AdminCentresPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="stock" element={<AdminStockPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="complaints" element={<ComplaintsManagementPage />} />
          <Route path="notifications" element={<NotificationCenterPage />} />
          <Route path="audit" element={<AdminAuditPage />} />
          <Route path="help" element={<HelpCenter />} />
        </Route>
      </Route>

      {/* Independent Teacher Interface */}
      <Route element={<ProtectedRoute allowedRoles={['teacher']} />}>
        <Route path="/teacher" element={<TeacherLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<TeacherOverviewPage />} />
          <Route path="students" element={<TeacherStudentsPage />} />
          <Route path="attendance" element={<TeacherAttendancePage />} />
          <Route path="stock" element={<TeacherStockPage />} />
          <Route path="preparation" element={<TeacherPreparationPage />} />
          <Route path="distributions" element={<TeacherDistributionPage />} />
          <Route path="corrections" element={<TeacherCorrectionsPage />} />
          <Route path="complaints" element={<ComplaintsManagementPage />} />
          <Route path="notifications" element={<TeacherNotificationsPage />} />
          <Route path="help" element={<HelpCenter />} />
        </Route>
      </Route>

      {/* Independent Parent Interface */}
      <Route element={<ProtectedRoute allowedRoles={['parent']} />}>
        <Route path="/parent" element={<ParentLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<ParentOverviewPage />} />
          <Route path="child" element={<ParentChildPage />} />
          <Route path="attendance" element={<ParentAttendancePage />} />
          <Route path="distributions" element={<ParentDistributionsPage />} />
          <Route path="nutrition" element={<ParentNutritionPage />} />
          <Route path="complaints" element={<ComplaintsManagementPage />} />
          <Route path="notifications" element={<ParentNotificationsPage />} />
          <Route path="help" element={<HelpCenter />} />
        </Route>
      </Route>

      {/* Independent Officer Interface */}
      <Route element={<ProtectedRoute allowedRoles={['officer']} />}>
        <Route path="/officer" element={<OfficerLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<OfficerOverviewPage />} />
          <Route path="centres" element={<OfficerCentresPage />} />
          <Route path="anomalies" element={<OfficerAnomaliesPage />} />
          <Route path="reports" element={<OfficerReportsPage />} />
          <Route path="complaints" element={<ComplaintsManagementPage />} />
          <Route path="notifications" element={<NotificationCenterPage />} />
          <Route path="help" element={<HelpCenter />} />
        </Route>
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <NotificationProvider>
          <AppRoutes />
        </NotificationProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
