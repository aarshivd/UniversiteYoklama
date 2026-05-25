import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { USER_ROLES } from '@/utils/constants';

import { Spinner as LoadingSpinner } from '@/components/atoms/Spinner';
import { ProtectedRoute } from '@/components/guards/ProtectedRoute';
import { GuestRoute } from '@/components/guards/GuestRoute';

import { DashboardLayout } from '@/components/templates/DashboardLayout';
import { AuthLayout } from '@/components/templates/AuthLayout';
import { MinimalLayout } from '@/components/templates/MinimalLayout';


const PageLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-primary-50/30">
    <div className="flex flex-col items-center gap-4">
      <LoadingSpinner size="lg" />
      <p className="text-sm text-secondary-500 animate-pulse">Yükleniyor...</p>
    </div>
  </div>
);

const Loadable = <P extends object>(Component: React.ComponentType<P>) =>
  function LoadableComponent(props: P) {
    return (
      <Suspense fallback={<PageLoader />}>
        <Component {...props} />
      </Suspense>
    );
  };


const LoginPage = Loadable(lazy(() => import('@/pages/auth/LoginPage')));
const RegisterPage = Loadable(lazy(() => import('@/pages/auth/RegisterPage')));
const ForgotPasswordPage = Loadable(lazy(() => import('@/pages/auth/ForgotPasswordPage')));
const ResetPasswordPage = Loadable(lazy(() => import('@/pages/auth/ResetPasswordPage')));
const DeviceBindingPage = Loadable(lazy(() => import('@/pages/auth/DeviceBindingPage')));
const DeviceChangeRequestPage = Loadable(lazy(() => import('@/pages/auth/DeviceChangeRequestPage')));
const BackupCodeLoginPage = Loadable(lazy(() => import('@/pages/auth/BackupCodeLoginPage')));
const SelectInterfacePage = Loadable(lazy(() => import('@/pages/auth/SelectInterface')));

const StudentDashboard = Loadable(lazy(() => import('@/pages/student/StudentDashboard')));
const StudentCourses = Loadable(lazy(() => import('@/pages/student/MyCourses')));
const StudentQRScanner = Loadable(lazy(() => import('@/pages/student/QRScannerPage')));
const StudentAttendance = Loadable(lazy(() => import('@/pages/student/AttendanceHistory')));
const StudentExcuses = Loadable(lazy(() => import('@/pages/student/MyExcuses')));
const StudentReports = Loadable(lazy(() => import('@/pages/student/MyReports')));
const StudentSubmitExcuse = Loadable(lazy(() => import('@/pages/student/SubmitExcuse')));
const StudentSecurity = Loadable(lazy(() => import('@/pages/student/Security')));

const TeacherDashboard = Loadable(lazy(() => import('@/pages/teacher/TeacherDashboard')));
const TeacherCourses = Loadable(lazy(() => import('@/pages/teacher/MyCourses')));
const TeacherStartSession = Loadable(lazy(() => import('@/pages/teacher/StartSession')));
const TeacherSessions = Loadable(lazy(() => import('@/pages/teacher/SessionHistory')));
const TeacherReports = Loadable(lazy(() => import('@/pages/teacher/TeacherReports')));
const TeacherCourseDetailPage = Loadable(lazy(() => import('@/pages/teacher/TeacherReports/CourseDetailPage')));
const TeacherSessionDetailPage = Loadable(lazy(() => import('@/pages/teacher/TeacherReports/SessionDetailPage')));
const TeacherActiveSession = Loadable(lazy(() => import('@/pages/teacher/ActiveSession')));
const TeacherCourseStudents = Loadable(lazy(() => import('@/pages/teacher/CourseStudents')));
const TeacherExcuseApprovals = Loadable(lazy(() => import('@/pages/teacher/ExcuseApprovals')));

const AdminDashboard = Loadable(lazy(() => import('@/pages/admin/AdminDashboard')));
const AdminCourses = Loadable(lazy(() => import('@/pages/admin/ManageCourses')));
const AdminStudents = Loadable(lazy(() => import('@/pages/admin/ManageStudents')));
const AdminTeachers = Loadable(lazy(() => import('@/pages/admin/ManageTeachers')));
const AdminClassrooms = Loadable(lazy(() => import('@/pages/admin/ManageClassrooms')));
const AdminSchedule = Loadable(lazy(() => import('@/pages/admin/ManageSchedule')));
const AdminDeviceRequests = Loadable(lazy(() => import('@/pages/admin/DeviceRequests')));
const AdminDeviceManagement = Loadable(lazy(() => import('@/pages/admin/DeviceManagement')));
const AdminExcuses = Loadable(lazy(() => import('@/pages/admin/ExcuseManagement')));
const AdminReports = Loadable(lazy(() => import('@/pages/admin/AdminReports')));
const AdminCourseDetailPage = Loadable(lazy(() => import('@/pages/admin/AdminReports/CourseDetailPage')));
const AdminSessionDetailPage = Loadable(lazy(() => import('@/pages/admin/AdminReports/SessionDetailPage')));
const AdminExamDetailPage = Loadable(lazy(() => import('@/pages/admin/AdminReports/ExamDetailPage')));
const AdminAuditLogs = Loadable(lazy(() => import('@/pages/admin/AuditLogs')));
const AdminSchedulePlanner = Loadable(lazy(() => import('@/pages/admin/SchedulePlanner')));
const AdminExamScheduler = Loadable(lazy(() => import('@/pages/admin/ExamScheduler')));
const AdminAttendanceManagement = Loadable(lazy(() => import('@/pages/admin/AttendanceManagement')));
const AdminSemesters = Loadable(lazy(() => import('@/pages/admin/ManageSemesters')));
const SuperAdminDashboard = Loadable(lazy(() => import('@/pages/superadmin/SuperAdminDashboard')));
const SuperAdminFacultyOverview = Loadable(lazy(() => import('@/pages/superadmin/FacultyOverview')));
const SuperAdminDepartments = Loadable(lazy(() => import('@/pages/superadmin/ManageDepartments')));
const SuperAdminUserManagement = Loadable(lazy(() => import('@/pages/superadmin/UserManagement')));
const SuperAdminReports = Loadable(lazy(() => import('@/pages/superadmin/FacultyReports')));

const AlfaAdminDashboard = Loadable(lazy(() => import('@/pages/alfaadmin/AlfaAdminDashboard')));
const AlfaAdminUniversityOverview = Loadable(lazy(() => import('@/pages/alfaadmin/UniversityOverview')));
const AlfaAdminFaculties = Loadable(lazy(() => import('@/pages/alfaadmin/ManageFaculties')));
const AlfaAdminSuperAdmins = Loadable(lazy(() => import('@/pages/alfaadmin/ManageSuperAdmins')));
const AlfaAdminSettings = Loadable(lazy(() => import('@/pages/alfaadmin/SystemSettings')));
const AlfaAdminReports = Loadable(lazy(() => import('@/pages/alfaadmin/GlobalReports')));

const ProfilePage = Loadable(lazy(() => import('@/pages/common/ProfilePage')));
const SettingsPage = Loadable(lazy(() => import('@/pages/common/SettingsPage')));
const HelpPage = Loadable(lazy(() => import('@/pages/common/HelpPage')));
const ForceChangePasswordPage = Loadable(lazy(() => import('@/pages/common/ForceChangePasswordPage')));

const NotFoundPage = Loadable(lazy(() => import('@/pages/errors/NotFoundPage')));
const UnauthorizedPage = Loadable(lazy(() => import('@/pages/errors/UnauthorizedPage')));
const ServerErrorPage = Loadable(lazy(() => import('@/pages/errors/ServerErrorPage')));

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <GuestRoute>
        <AuthLayout />
      </GuestRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/login" replace /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      { path: 'device-binding', element: <DeviceBindingPage /> },
      { path: 'device-change-request', element: <DeviceChangeRequestPage /> },
      { path: 'backup-code-login', element: <BackupCodeLoginPage /> },
    ],
  },

  {
    path: '/select-interface',
    element: (
      <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN, USER_ROLES.ALFA_ADMIN]}>
        <SelectInterfacePage />
      </ProtectedRoute>
    ),
  },

  {
    path: '/student',
    element: (
      <ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <StudentDashboard /> },
      { path: 'courses', element: <StudentCourses /> },
      { path: 'qr-scanner', element: <StudentQRScanner /> },
      { path: 'attendance', element: <StudentAttendance /> },
      { path: 'excuses', element: <StudentExcuses /> },
      { path: 'reports', element: <StudentReports /> },
      { path: 'submit-excuse', element: <StudentSubmitExcuse /> },
      { path: 'security', element: <StudentSecurity /> },
      { path: 'my-devices', element: <Navigate to="/student/security" replace /> },
      { path: 'backup-codes', element: <Navigate to="/student/security?tab=backup" replace /> },
    ],
  },

  {
    path: '/teacher',
    element: (
      <ProtectedRoute allowedRoles={[USER_ROLES.TEACHER, USER_ROLES.ADMIN, USER_ROLES.SUPER_ADMIN, USER_ROLES.ALFA_ADMIN]}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <TeacherDashboard /> },
      { path: 'courses', element: <TeacherCourses /> },
      { path: 'start-session', element: <TeacherStartSession /> },
      { path: 'sessions', element: <TeacherSessions /> },
      {
        path: 'reports',
        children: [
          { index: true, element: <TeacherReports /> },
          { path: 'course/:courseId', element: <TeacherCourseDetailPage /> },
          { path: 'course/:courseId/session/:sessionId', element: <TeacherSessionDetailPage /> },
        ],
      },
      { path: 'active-session/:sessionId', element: <TeacherActiveSession /> },
      { path: 'course/:courseId/students', element: <TeacherCourseStudents /> },
      { path: 'excuse-approvals', element: <TeacherExcuseApprovals /> },
    ],
  },

  {
    path: '/admin',
    element: (
      <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <AdminDashboard /> },
      { path: 'courses', element: <AdminCourses /> },
      { path: 'students', element: <AdminStudents /> },
      { path: 'teachers', element: <AdminTeachers /> },
      { path: 'classrooms', element: <AdminClassrooms /> },
      { path: 'schedule', element: <AdminSchedule /> },
      { path: 'schedule-planner', element: <AdminSchedulePlanner /> },
      { path: 'exam-scheduler', element: <AdminExamScheduler /> },
      { path: 'device-requests', element: <AdminDeviceRequests /> },
      { path: 'device-management', element: <AdminDeviceManagement /> },
      { path: 'excuses', element: <AdminExcuses /> },
      {
        path: 'reports',
        children: [
          { index: true, element: <AdminReports /> },
          { path: 'course/:courseId', element: <AdminCourseDetailPage /> },
          { path: 'course/:courseId/session/:sessionId', element: <AdminSessionDetailPage /> },
          { path: 'course/:courseId/exam/:examId', element: <AdminExamDetailPage /> },
        ],
      },
      { path: 'attendance-management', element: <AdminAttendanceManagement /> },
      { path: 'audit-logs', element: <AdminAuditLogs /> },
      { path: 'semesters', element: <AdminSemesters /> },
      { path: 'settings', element: <AlfaAdminSettings /> },
    ],
  },

  {
    path: '/superadmin',
    element: (
      <ProtectedRoute allowedRoles={[USER_ROLES.SUPER_ADMIN]}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <SuperAdminDashboard /> },
      { path: 'faculty-overview', element: <SuperAdminFacultyOverview /> },
      { path: 'departments', element: <SuperAdminDepartments /> },
      { path: 'user-management', element: <SuperAdminUserManagement /> },
      { path: 'admins', element: <Navigate to="/superadmin/user-management" replace /> },
      { path: 'promote-teachers', element: <Navigate to="/superadmin/user-management" replace /> },
      { path: 'reports', element: <SuperAdminReports /> },
    ],
  },

  {
    path: '/alfaadmin',
    element: (
      <ProtectedRoute allowedRoles={[USER_ROLES.ALFA_ADMIN]}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <AlfaAdminDashboard /> },
      { path: 'university-overview', element: <AlfaAdminUniversityOverview /> },
      { path: 'faculties', element: <AlfaAdminFaculties /> },
      { path: 'superadmins', element: <AlfaAdminSuperAdmins /> },
      { path: 'reports', element: <AlfaAdminReports /> },
    ],
  },

  {
    path: '/force-change-password',
    element: (
      <ProtectedRoute>
        <ForceChangePasswordPage />
      </ProtectedRoute>
    ),
  },

  {
    path: '/',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'profile', element: <ProfilePage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'help', element: <HelpPage /> },
    ],
  },

  {
    path: '/',
    element: <MinimalLayout />,
    children: [
      { path: 'unauthorized', element: <UnauthorizedPage /> },
      { path: '500', element: <ServerErrorPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

