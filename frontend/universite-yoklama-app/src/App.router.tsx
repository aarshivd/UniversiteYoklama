import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import LoadingSpinner from '@/components/LoadingSpinner';

// =============================================
// LAZY LOADED PAGES
// =============================================

// Auth Pages
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));

// Dashboard Pages
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const AdminDashboardPage = lazy(() => import('@/pages/AdminDashboardPage'));
const TeacherDashboardPage = lazy(() => import('@/pages/TeacherDashboardPage'));
const StudentDashboardPage = lazy(() => import('@/pages/StudentDashboardPage'));

// Course Pages
const CoursesPage = lazy(() => import('@/pages/CoursesPage'));
const AdminCoursesPage = lazy(() => import('@/pages/AdminCoursesPage'));
const TeacherCoursesPage = lazy(() => import('@/pages/TeacherCoursesPage'));
const StudentCoursesPage = lazy(() => import('@/pages/StudentCoursesPage'));

// Attendance Pages
const AttendancePage = lazy(() => import('@/pages/AttendancePage'));

// Admin Pages
const UsersPage = lazy(() => import('@/pages/UsersPage'));
const ClassroomsPage = lazy(() => import('@/pages/ClassroomsPage'));
const AdminStudentAssignmentPage = lazy(() => import('@/pages/AdminStudentAssignmentPage'));
const AdminExcusePage = lazy(() => import('@/pages/AdminExcusePage'));
const AdminReportsPage = lazy(() => import('@/pages/AdminReportsPage'));

// Student Pages
const StudentExcusePage = lazy(() => import('@/pages/StudentExcusePage'));
const StudentExcuseStatusPage = lazy(() => import('@/pages/StudentExcuseStatusPage'));
const StudentReportsPage = lazy(() => import('@/pages/StudentReportsPage'));

// Teacher Pages
const TeacherReportsPage = lazy(() => import('@/pages/TeacherReportsPage'));
const SessionStudentsPage = lazy(() => import('@/components/SessionStudentsPage'));

// =============================================
// LOADING COMPONENT
// =============================================

const PageLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-primary-50/30">
    <div className="flex flex-col items-center gap-4">
      <LoadingSpinner size="lg" />
      <p className="text-sm text-secondary-500 animate-pulse">Yükleniyor...</p>
    </div>
  </div>
);

// =============================================
// MAIN APP COMPONENT
// =============================================

function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Routes with Layout */}
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            {/* Dashboard - Role-based redirect */}
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/teacher/dashboard" element={<TeacherDashboardPage />} />
            <Route path="/student/dashboard" element={<StudentDashboardPage />} />

            {/* Courses */}
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/admin/courses" element={<AdminCoursesPage />} />
            <Route path="/teacher/courses" element={<TeacherCoursesPage />} />
            <Route path="/student/courses" element={<StudentCoursesPage />} />

            {/* Attendance */}
            <Route path="/attendance" element={<AttendancePage />} />
            <Route
              path="/session/:sessionId/students"
              element={<SessionStudentsPage />}
            />

            {/* Admin Only */}
            <Route path="/users" element={<UsersPage />} />
            <Route path="/classrooms" element={<ClassroomsPage />} />
            <Route
              path="/admin/student-assignment"
              element={<AdminStudentAssignmentPage />}
            />
            <Route path="/admin/excuses" element={<AdminExcusePage />} />
            <Route path="/admin/reports" element={<AdminReportsPage />} />

            {/* Student Only */}
            <Route path="/student/excuse" element={<StudentExcusePage />} />
            <Route
              path="/student/excuse-status"
              element={<StudentExcuseStatusPage />}
            />
            <Route path="/student/reports" element={<StudentReportsPage />} />

            {/* Teacher Only */}
            <Route path="/teacher/reports" element={<TeacherReportsPage />} />
          </Route>

          {/* Redirects */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default AppRouter;