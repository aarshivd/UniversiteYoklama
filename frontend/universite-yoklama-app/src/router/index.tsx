import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { USER_ROLES } from '@/utils/constants';

// Components
import { Spinner as LoadingSpinner } from '@/components/atoms/Spinner';
import { ProtectedRoute } from '@/components/guards/ProtectedRoute';
import { GuestRoute } from '@/components/guards/GuestRoute';

// Layouts
import { DashboardLayout } from '@/components/templates/DashboardLayout';
import { AuthLayout } from '@/components/templates/AuthLayout';
import { MinimalLayout } from '@/components/templates/MinimalLayout';

// =============================================
// LOADING COMPONENT & HELPER
// =============================================

const PageLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-primary-50/30">
    <div className="flex flex-col items-center gap-4">
      <LoadingSpinner size="lg" />
      <p className="text-sm text-secondary-500 animate-pulse">Yükleniyor...</p>
    </div>
  </div>
);

const Loadable = (Component: React.ComponentType<any>) => (props: any) => (
  <Suspense fallback={<PageLoader />}>
    <Component {...props} />
  </Suspense>
);

// =============================================
// LAZY LOADED PAGES
// =============================================

// Auth Pages
const LoginPage = Loadable(lazy(() => import('@/pages/auth/LoginPage')));
const RegisterPage = Loadable(lazy(() => import('@/pages/auth/RegisterPage')));
const ForgotPasswordPage = Loadable(lazy(() => import('@/pages/auth/ForgotPasswordPage')));
const ResetPasswordPage = Loadable(lazy(() => import('@/pages/auth/ResetPasswordPage')));
const DeviceBindingPage = Loadable(lazy(() => import('@/pages/auth/DeviceBindingPage')));
const DeviceChangeRequestPage = Loadable(lazy(() => import('@/pages/auth/DeviceChangeRequestPage')));

// Student Pages
const StudentDashboard = Loadable(lazy(() => import('@/pages/StudentDashboardPage')));
const StudentCourses = Loadable(lazy(() => import('@/pages/StudentCoursesPage')));
const StudentQRScanner = Loadable(lazy(() => import('@/pages/student/QRScannerPage')));
const StudentAttendance = Loadable(lazy(() => import('@/pages/AttendancePage')));
const StudentExcuses = Loadable(lazy(() => import('@/pages/StudentExcusePage')));
const StudentReports = Loadable(lazy(() => import('@/pages/StudentReportsPage')));

// Teacher Pages
const TeacherDashboard = Loadable(lazy(() => import('@/pages/TeacherDashboardPage')));
const TeacherCourses = Loadable(lazy(() => import('@/pages/TeacherCoursesPage')));
const TeacherStartSession = Loadable(lazy(() => import('@/pages/teacher/StartSessionPage')));
const TeacherSessions = Loadable(lazy(() => import('@/pages/teacher/SessionsPage')));
const TeacherExcuses = Loadable(lazy(() => import('@/pages/teacher/ExcusesPage')));
const TeacherReports = Loadable(lazy(() => import('@/pages/TeacherReportsPage')));

// Admin Pages
const AdminDashboard = Loadable(lazy(() => import('@/pages/AdminDashboardPage')));
const AdminCourses = Loadable(lazy(() => import('@/pages/AdminCoursesPage')));
const AdminStudents = Loadable(lazy(() => import('@/pages/UsersPage'))); // Mapped to UsersPage
const AdminTeachers = Loadable(lazy(() => import('@/pages/admin/TeachersPage')));
const AdminClassrooms = Loadable(lazy(() => import('@/pages/ClassroomsPage')));
const AdminSchedule = Loadable(lazy(() => import('@/pages/admin/SchedulePage')));
const AdminDeviceRequests = Loadable(lazy(() => import('@/pages/admin/DeviceRequestsPage')));
const AdminExcuses = Loadable(lazy(() => import('@/pages/AdminExcusePage')));
const AdminReports = Loadable(lazy(() => import('@/pages/AdminReportsPage')));

// SuperAdmin Pages
const SuperAdminDashboard = Loadable(lazy(() => import('@/pages/superadmin/DashboardPage')));
const SuperAdminFacultyOverview = Loadable(lazy(() => import('@/pages/superadmin/FacultyOverviewPage')));
const SuperAdminDepartments = Loadable(lazy(() => import('@/pages/superadmin/DepartmentsPage')));
const SuperAdminAdmins = Loadable(lazy(() => import('@/pages/superadmin/AdminsPage')));
const SuperAdminPromoteTeachers = Loadable(lazy(() => import('@/pages/superadmin/PromoteTeachersPage')));
const SuperAdminReports = Loadable(lazy(() => import('@/pages/superadmin/ReportsPage')));

// AlfaAdmin Pages
const AlfaAdminDashboard = Loadable(lazy(() => import('@/pages/alfaadmin/DashboardPage')));
const AlfaAdminUniversityOverview = Loadable(lazy(() => import('@/pages/alfaadmin/UniversityOverviewPage')));
const AlfaAdminFaculties = Loadable(lazy(() => import('@/pages/alfaadmin/FacultiesPage')));
const AlfaAdminSuperAdmins = Loadable(lazy(() => import('@/pages/alfaadmin/SuperAdminsPage')));
const AlfaAdminSettings = Loadable(lazy(() => import('@/pages/alfaadmin/SettingsPage')));
const AlfaAdminReports = Loadable(lazy(() => import('@/pages/alfaadmin/ReportsPage')));

// Common Pages
const ProfilePage = Loadable(lazy(() => import('@/pages/common/ProfilePage')));
const SettingsPage = Loadable(lazy(() => import('@/pages/common/SettingsPage')));
const HelpPage = Loadable(lazy(() => import('@/pages/common/HelpPage')));

// Error Pages
const NotFoundPage = Loadable(lazy(() => import('@/pages/errors/NotFoundPage')));
const UnauthorizedPage = Loadable(lazy(() => import('@/pages/errors/UnauthorizedPage')));
const ServerErrorPage = Loadable(lazy(() => import('@/pages/errors/ServerErrorPage')));

export const router = createBrowserRouter([
  // ========== AUTH ROUTES ==========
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
    ],
  },

  // ========== STUDENT ROUTES ==========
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
    ],
  },

  // ========== TEACHER ROUTES ==========
  {
    path: '/teacher',
    element: (
      <ProtectedRoute allowedRoles={[USER_ROLES.TEACHER]}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <TeacherDashboard /> },
      { path: 'courses', element: <TeacherCourses /> },
      { path: 'start-session', element: <TeacherStartSession /> },
      { path: 'sessions', element: <TeacherSessions /> },
      { path: 'excuses', element: <TeacherExcuses /> },
      { path: 'reports', element: <TeacherReports /> },
    ],
  },

  // ========== ADMIN ROUTES ==========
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
      { path: 'device-requests', element: <AdminDeviceRequests /> },
      { path: 'excuses', element: <AdminExcuses /> },
      { path: 'reports', element: <AdminReports /> },
    ],
  },

  // ========== SUPER ADMIN ROUTES ==========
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
      { path: 'admins', element: <SuperAdminAdmins /> },
      { path: 'promote-teachers', element: <SuperAdminPromoteTeachers /> },
      { path: 'reports', element: <SuperAdminReports /> },
    ],
  },

  // ========== ALFA ADMIN ROUTES ==========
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
      { path: 'settings', element: <AlfaAdminSettings /> },
      { path: 'reports', element: <AlfaAdminReports /> },
    ],
  },

  // ========== COMMON ROUTES ==========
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

  // ========== ERROR ROUTES ==========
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
