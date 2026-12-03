import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { AuthProvider } from './lib/AuthProvider';
import { AcademicYearsPage } from './pages/AcademicYearsPage';
import { ClassesPage } from './pages/ClassesPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoginPage } from './pages/LoginPage';
import { PortalHomePage } from './pages/PortalHomePage';
import { ProtectedRoute } from './pages/ProtectedRoute';
import { RegisterSchoolPage } from './pages/RegisterSchoolPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { StudentsPage } from './pages/StudentsPage';
import { UsersPage } from './pages/UsersPage';
import { FeesPage } from './pages/FeesPage';
import { EnrollmentsPage } from './pages/EnrollmentsPage';
import { ParentsPage } from './pages/ParentsPage';
import { ParentProfilePage } from './pages/ParentProfilePage';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { StudentRosterReportPage } from './pages/StudentRosterReportPage';
import { getRoleHomePath } from './lib/authRoutes';
import { useAuth } from './lib/useAuth';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register-school" element={<RegisterSchoolPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to={user ? getRoleHomePath(user.role) : '/login'} replace />} />
          <Route element={<ProtectedRoute roles={['admin', 'teacher']} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/student-roster" element={<StudentRosterReportPage />} />
            <Route path="/students/:studentId" element={<StudentProfilePage />} />
            <Route path="/parents" element={<ParentsPage />} />
            <Route path="/parents/:parentId" element={<ParentProfilePage />} />
            <Route path="/academic-years" element={<AcademicYearsPage />} />
            <Route path="/classes" element={<ClassesPage />} />
            <Route path="/fees" element={<FeesPage />} />
            <Route path="/enrollments" element={<EnrollmentsPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['student', 'parent']} />}>
            <Route path="/portal" element={<PortalHomePage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
