import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { QuizWorkspaceLayout } from './components/QuizWorkspaceLayout';
import { QuizWorkspacePage } from './pages/quiz/QuizWorkspacePage';
import { PlatformLayout } from './components/PlatformLayout';
import { AuthProvider } from './lib/AuthProvider';
import { AcademicYearsPage } from './pages/AcademicYearsPage';
import { ClassesPage } from './pages/ClassesPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { UserProfilePage } from './pages/UserProfilePage';
import { DashboardPage } from './pages/DashboardPage';
import { PlatformDashboardPage } from './pages/PlatformDashboardPage';
import { PlatformCredentialRequestsPage } from './pages/PlatformCredentialRequestsPage';
import { PlatformSharedAcademicReviewPage } from './pages/PlatformSharedAcademicReviewPage';
import { PlatformGkReportsPage } from './pages/PlatformGkReportsPage';
import { PlatformGkMasterDataPage } from './pages/PlatformGkMasterDataPage';
import { PlatformGkGeographyPage } from './pages/PlatformGkGeographyPage';
import { PlatformGkComparisonsPage } from './pages/PlatformGkComparisonsPage';
import { PlatformSchoolDetailPage } from './pages/PlatformSchoolDetailPage';
import { SchoolCredentialRequestsPage } from './pages/SchoolCredentialRequestsPage';
import { EventsPage } from './pages/EventsPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoginPage } from './pages/LoginPage';
import { PortalHomePage } from './pages/PortalHomePage';
import { ProtectedRoute } from './pages/ProtectedRoute';
import { QuizDashboardPage } from './pages/QuizDashboardPage';
import { RegisterSchoolPage } from './pages/RegisterSchoolPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { StudentsPage } from './pages/StudentsPage';
import { MyClassStudentsPage } from './pages/MyClassStudentsPage';
import { UsersPage } from './pages/UsersPage';
import { FeesPage } from './pages/FeesPage';
import { EnrollmentsPage } from './pages/EnrollmentsPage';
import { ParentsPage } from './pages/ParentsPage';
import { ParentProfilePage } from './pages/ParentProfilePage';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { StudentRosterReportPage } from './pages/StudentRosterReportPage';
import { AcademicManagementPage } from './pages/AcademicManagementPage';
import { MasterTimetablePage } from './pages/MasterTimetablePage';
import { MyTimetablePage } from './pages/MyTimetablePage';
import { PeriodSettingsPage } from './pages/PeriodSettingsPage';
import { AttendancePage } from './pages/AttendancePage';
import { MonthlyAttendancePage } from './pages/MonthlyAttendancePage';
import { QuestionBankPage } from './pages/quiz/QuestionBankPage';
import { GkBankPage } from './pages/quiz/GkBankPage';
import { GkKnowledgeRecordsPage } from './pages/quiz/GkKnowledgeRecordsPage';
import { GkNotesPage } from './pages/GkNotesPage';
import { GkWorldDataPage } from './pages/GkWorldDataPage';
import { QuizzesPage } from './pages/quiz/QuizzesPage';
import { SelectionManagementPage } from './pages/quiz/SelectionManagementPage';
import { LiveQuizPage } from './pages/quiz/LiveQuizPage';
import { QuizResultsPage } from './pages/quiz/QuizResultsPage';
import { HousesGroupsPage } from './pages/quiz/HousesGroupsPage';
import { CurriculumBrowserPage } from './pages/CurriculumBrowserPage';
import { QuizRoundLibraryPage } from './pages/quiz/QuizRoundLibraryPage';
import { getRoleHomePath } from './lib/authRoutes';
import { useAuth } from './lib/useAuth';

import type { UserRole } from './types';

const quizStaffRoles: UserRole[] = [
  'admin',
  'academic_coordinator',
  'academic_head',
  'principal',
  'exam_coordinator',
  'teacher',
  'eca_coordinator',
  'quiz_club_coach',
  'dance_coach',
  'sports_coach',
  'house_coordinator',
  'quiz_coordinator',
  'quiz_organizer',
];

const allQuizParticipantRoles: UserRole[] = [...quizStaffRoles, 'student', 'parent'];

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
      <Route element={<ProtectedRoute roles={['platform_admin']} />}>
        <Route element={<PlatformLayout />}>
          <Route path="/platform" element={<PlatformDashboardPage />} />
          <Route path="/platform/credential-requests" element={<PlatformCredentialRequestsPage />} />
          <Route path="/platform/shared-academic-review" element={<PlatformSharedAcademicReviewPage />} />
          <Route path="/platform/gk-bank" element={<GkBankPage />} />
          <Route path="/platform/gk-knowledge" element={<GkKnowledgeRecordsPage />} />
          <Route path="/platform/gk-notes" element={<GkNotesPage />} />
          <Route path="/platform/gk-master-data" element={<PlatformGkMasterDataPage />} />
          <Route path="/platform/gk-geography" element={<PlatformGkGeographyPage />} />
          <Route path="/platform/gk-comparisons" element={<PlatformGkComparisonsPage />} />
          <Route path="/platform/gk-reports" element={<PlatformGkReportsPage />} />
          <Route path="/platform/schools/:id" element={<PlatformSchoolDetailPage />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route path="/my-profile" element={<UserProfilePage />} />
        <Route element={<ProtectedRoute roles={quizStaffRoles} />}>
          <Route path="/quiz-workspace/:quizId" element={<QuizWorkspaceLayout />}>
            <Route index element={<QuizWorkspacePage />} />
            <Route path=":section" element={<QuizWorkspacePage />} />
          </Route>
        </Route>
        <Route element={<AppLayout />}>
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/school-admin/credential-requests" element={<SchoolCredentialRequestsPage />} />
          </Route>
          <Route index element={<Navigate to={user ? getRoleHomePath(user.role) : '/login'} replace />} />
          <Route element={<ProtectedRoute roles={['teacher']} />}>
            <Route path="/my-class-students" element={<MyClassStudentsPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin', 'teacher', 'principal', 'academic_head']} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/students/:studentId" element={<StudentProfilePage />} />
            <Route path="/parents" element={<ParentsPage />} />
            <Route path="/parents/:parentId" element={<ParentProfilePage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['teacher', 'eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach', 'student', 'parent']} />}>
            <Route path="/my-timetable" element={<MyTimetablePage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin', 'level_coordinator', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'teacher', 'eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach']} />}>
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/attendance/monthly" element={<MonthlyAttendancePage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'teacher', 'eca_coordinator', 'quiz_club_coach']} />}>
            <Route path="/quiz/questions" element={<QuestionBankPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['platform_admin', 'admin', 'teacher', 'eca_coordinator', 'quiz_club_coach', 'quiz_coordinator', 'quiz_organizer', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'student', 'parent']} />}>
            <Route path="/gk-notes" element={<GkNotesPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['platform_admin', 'admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'teacher', 'eca_coordinator', 'quiz_club_coach', 'quiz_coordinator', 'quiz_organizer', 'student', 'parent']} />}>
            <Route path="/gk-bank" element={<GkBankPage />} />
            <Route path="/gk-world-data" element={<GkWorldDataPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={allQuizParticipantRoles} />}>
            <Route path="/quiz" element={<QuizDashboardPage />} />
            <Route path="/quiz/live/:quizId" element={<LiveQuizPage />} />
            <Route path="/quiz/results" element={<QuizResultsPage />} />
            <Route path="/quiz/results/:quizId" element={<QuizResultsPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={quizStaffRoles} />}>
            <Route path="/quiz-dashboard/:eventId" element={<QuizDashboardPage />} />
            <Route path="/quiz/manage" element={<QuizzesPage />} />
            <Route path="/quiz/selections/:quizId" element={<SelectionManagementPage />} />
            <Route path="/quiz/round-library" element={<QuizRoundLibraryPage />} />
            <Route path="/events" element={<EventsPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={quizStaffRoles} />}>
            <Route path="/houses-groups" element={<HousesGroupsPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator']} />}>
            <Route path="/master-timetable" element={<MasterTimetablePage />} />
            <Route path="/academic-years" element={<AcademicYearsPage />} />
            <Route path="/academic-management" element={<AcademicManagementPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin', 'academic_coordinator', 'academic_head', 'principal']} />}>
            <Route path="/classes" element={<ClassesPage />} />
            <Route path="/curriculum" element={<CurriculumBrowserPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/student-roster" element={<StudentRosterReportPage />} />
            <Route path="/fees" element={<FeesPage />} />
            <Route path="/enrollments" element={<EnrollmentsPage />} />
            <Route path="/users" element={<UsersPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager']} />}>
            <Route path="/period-settings" element={<PeriodSettingsPage />} />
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
