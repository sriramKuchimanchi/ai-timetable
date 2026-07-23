import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastProvider } from '@/components/ui/Toast';
import ProtectedRoute, { GuestRoute } from '@/components/layout/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { ROLES, ROLE_HOME } from '@/lib/constants';

// Auth pages
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage';

// Shared
import ProfilePage from '@/pages/ProfilePage';

// Admin pages
import AdminDashboardPage from '@/pages/admin/AdminDashboardPage';
import AdminStudentsPage from '@/pages/admin/AdminStudentsPage';
import AdminTeachersPage from '@/pages/admin/AdminTeachersPage';
import AdminParentsPage from '@/pages/admin/AdminParentsPage';
import AdminSubjectsPage from '@/pages/admin/AdminSubjectsPage';
import AdminClassesPage from '@/pages/admin/AdminClassesPage';
import AdminTimetablePage from '@/pages/admin/AdminTimetablePage';
import AdminReportsPage from '@/pages/admin/AdminReportsPage';

// Teacher pages
import TeacherDashboardPage from '@/pages/teacher/TeacherDashboardPage';
import TeacherHomeworkPage from '@/pages/teacher/TeacherHomeworkPage';
import TeacherStudentsPage from '@/pages/teacher/TeacherStudentsPage';
import TeacherGradingPage from '@/pages/teacher/TeacherGradingPage';
import TeacherTimetablePage from '@/pages/teacher/TeacherTimetablePage';

// Student pages
import StudentDashboardPage from '@/pages/student/StudentDashboardPage';
import StudentNotificationsPage from '@/pages/student/StudentNotificationsPage';
import StudentTimetablePage from '@/pages/student/StudentTimetablePage';
import StudentHomeworkPage from '@/pages/student/StudentHomeworkPage';
import StudentHistoryPage from '@/pages/student/StudentHistoryPage';
import StudentPerformancePage from '@/pages/student/StudentPerformancePage';

// Parent pages
import ParentDashboardPage from '@/pages/parent/ParentDashboardPage';
import ParentChildProfilePage from '@/pages/parent/ParentChildProfilePage';
import ParentTimetablePage from '@/pages/parent/ParentTimetablePage';
import ParentHomeworkPage from '@/pages/parent/ParentHomeworkPage';
import ParentPerformancePage from '@/pages/parent/ParentPerformancePage';

function RoleRedirect() {
  const { isAuthenticated, role, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  // Profile still loading — don't redirect yet to avoid infinite loop
  if (!role) return null;
  return <Navigate to={ROLE_HOME[role] || '/login'} replace />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public auth routes — GuestRoute redirects logged-in users to their dashboard */}
            <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
            <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
            <Route path="/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Protected role-aware dashboard routes */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              {/* Super Admin */}
              <Route path="/admin" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}><AdminDashboardPage /></ProtectedRoute>} />
              <Route path="/admin/students" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}><AdminStudentsPage /></ProtectedRoute>} />
              <Route path="/admin/teachers" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}><AdminTeachersPage /></ProtectedRoute>} />
              <Route path="/admin/parents" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}><AdminParentsPage /></ProtectedRoute>} />
              <Route path="/admin/subjects" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}><AdminSubjectsPage /></ProtectedRoute>} />
              <Route path="/admin/classes" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}><AdminClassesPage /></ProtectedRoute>} />
              <Route path="/admin/timetable" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}><AdminTimetablePage /></ProtectedRoute>} />
              <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}><AdminReportsPage /></ProtectedRoute>} />

              {/* Teacher */}
              <Route path="/teacher" element={<ProtectedRoute allowedRoles={[ROLES.TEACHER]}><TeacherDashboardPage /></ProtectedRoute>} />
              <Route path="/teacher/homework" element={<ProtectedRoute allowedRoles={[ROLES.TEACHER]}><TeacherHomeworkPage /></ProtectedRoute>} />
              <Route path="/teacher/students" element={<ProtectedRoute allowedRoles={[ROLES.TEACHER]}><TeacherStudentsPage /></ProtectedRoute>} />
              <Route path="/teacher/grading" element={<ProtectedRoute allowedRoles={[ROLES.TEACHER]}><TeacherGradingPage /></ProtectedRoute>} />
              <Route path="/teacher/timetable" element={<ProtectedRoute allowedRoles={[ROLES.TEACHER]}><TeacherTimetablePage /></ProtectedRoute>} />

              {/* Student */}
              <Route path="/student" element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]}><StudentDashboardPage /></ProtectedRoute>} />
              <Route path="/student/notifications" element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]}><StudentNotificationsPage /></ProtectedRoute>} />
              <Route path="/student/profile" element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]}><ProfilePage /></ProtectedRoute>} />
              <Route path="/student/timetable" element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]}><StudentTimetablePage /></ProtectedRoute>} />
              <Route path="/student/homework" element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]}><StudentHomeworkPage /></ProtectedRoute>} />
              <Route path="/student/history" element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]}><StudentHistoryPage /></ProtectedRoute>} />
              <Route path="/student/performance" element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]}><StudentPerformancePage /></ProtectedRoute>} />

              {/* Parent */}
              <Route path="/parent" element={<ProtectedRoute allowedRoles={[ROLES.PARENT]}><ParentDashboardPage /></ProtectedRoute>} />
              <Route path="/parent/child" element={<ProtectedRoute allowedRoles={[ROLES.PARENT]}><ParentChildProfilePage /></ProtectedRoute>} />
              <Route path="/parent/timetable" element={<ProtectedRoute allowedRoles={[ROLES.PARENT]}><ParentTimetablePage /></ProtectedRoute>} />
              <Route path="/parent/homework" element={<ProtectedRoute allowedRoles={[ROLES.PARENT]}><ParentHomeworkPage /></ProtectedRoute>} />
              <Route path="/parent/performance" element={<ProtectedRoute allowedRoles={[ROLES.PARENT]}><ParentPerformancePage /></ProtectedRoute>} />

              {/* Shared profile (all roles) */}
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            {/* Root → role home */}
            <Route path="/" element={<RoleRedirect />} />
            <Route path="*" element={<RoleRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
