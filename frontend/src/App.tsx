import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { AuthProvider } from './lib/AuthProvider';
import { AcademicYearsPage } from './pages/AcademicYearsPage';
import { ClassesPage } from './pages/ClassesPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { UserProfilePage } from './pages/UserProfilePage';
import { DashboardPage } from './pages/DashboardPage';
import { DailyTeachingOverviewPage } from './pages/DailyTeachingOverviewPage';
import { AssignmentsPage } from './pages/AssignmentsPage';
import { ProjectActivitiesPage } from './pages/ProjectActivitiesPage';
import { StudentWorkPage } from './pages/StudentWorkPage';
import { AssignmentSubmissionsPage } from './pages/AssignmentSubmissionsPage';
import { AssessmentQuestionBankPage } from './pages/AssessmentQuestionBankPage';
import { DailyLearningRecordPage } from './pages/DailyLearningRecordPage';
import { ClassDailyPerformancePage } from './pages/ClassDailyPerformancePage';
import { ClassAnalyticsPage } from './pages/ClassAnalyticsPage';
import { ProgressReportsPage } from './pages/ProgressReportsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { EventsPage } from './pages/EventsPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoginPage } from './pages/LoginPage';
import { PortalHomePage } from './pages/PortalHomePage';
import { StudentLearningProfilePage } from './pages/StudentLearningProfilePage';
import { TeacherFollowUpDashboardPage } from './pages/TeacherFollowUpDashboardPage';
import { LearningSupportAnalyticsPage } from './pages/LearningSupportAnalyticsPage';
import { InterventionMonitoringPage } from './pages/InterventionMonitoringPage';
import { LearningSignalsPage } from './pages/LearningSignalsPage';
import { ProtectedRoute } from './pages/ProtectedRoute';
import { QuizDashboardPage } from './pages/QuizDashboardPage';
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
import { AcademicManagementPage } from './pages/AcademicManagementPage';
import { MasterTimetablePage } from './pages/MasterTimetablePage';
import { MyTimetablePage } from './pages/MyTimetablePage';
import { PeriodSettingsPage } from './pages/PeriodSettingsPage';
import { AttendancePage } from './pages/AttendancePage';
import { MonthlyAttendancePage } from './pages/MonthlyAttendancePage';
import { QuestionBankPage } from './pages/quiz/QuestionBankPage';
import { QuizzesPage } from './pages/quiz/QuizzesPage';
import { LiveQuizPage } from './pages/quiz/LiveQuizPage';
import { QuizResultsPage } from './pages/quiz/QuizResultsPage';
import { HousesGroupsPage } from './pages/quiz/HousesGroupsPage';
import { getRoleHomePath } from './lib/authRoutes';
import { useAuth } from './lib/useAuth';
import './App.css';
import './theme.css';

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
      <Route element={<ProtectedRoute />}>
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route path="/my-profile" element={<UserProfilePage />} />
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to={user ? getRoleHomePath(user.role) : '/login'} replace />} />
          <Route element={<ProtectedRoute roles={['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager', 'teacher', 'eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach']} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/daily-teaching" element={<DailyTeachingOverviewPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'teacher']} />}>
            <Route path="/assignments" element={<AssignmentsPage />} />
            <Route path="/project-activities" element={<ProjectActivitiesPage />} />
            <Route path="/classwork-activities" element={<Navigate to="/assignments?kind=classwork" replace />} />
            <Route path="/homework-activities" element={<Navigate to="/assignments?kind=homework" replace />} />
            <Route path="/assessment-questions" element={<AssessmentQuestionBankPage />} />
            <Route path="/daily-learning-records" element={<DailyLearningRecordPage />} />
            <Route path="/class-daily-performance" element={<ClassDailyPerformancePage />} />
            <Route path="/teacher-follow-ups" element={<TeacherFollowUpDashboardPage />} />
            <Route path="/assignments/:assignmentId/submissions" element={<AssignmentSubmissionsPage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/students/:studentId" element={<StudentProfilePage />} />
            <Route path="/parents" element={<ParentsPage />} />
            <Route path="/parents/:parentId" element={<ParentProfilePage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager', 'level_coordinator', 'teacher', 'parent']} />}>
            <Route path="/class-analytics" element={<ClassAnalyticsPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager', 'level_coordinator', 'teacher']} />}>
            <Route path="/learning-support-analytics" element={<LearningSupportAnalyticsPage />} />
            <Route path="/intervention-monitoring" element={<InterventionMonitoringPage />} />
            <Route path="/learning-signals" element={<LearningSignalsPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin', 'academic_head', 'principal']} />}>
            <Route path="/audit-logs" element={<AuditLogsPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager', 'level_coordinator', 'teacher']} />}>
            <Route path="/progress-reports" element={<ProgressReportsPage />} />
            <Route path="/learning-profile/:studentId" element={<StudentLearningProfilePage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['student']} />}>
            <Route path="/learning-profile" element={<StudentLearningProfilePage />} />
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
          <Route element={<ProtectedRoute roles={allQuizParticipantRoles} />}>
            <Route path="/quiz" element={<QuizDashboardPage />} />
            <Route path="/quiz-dashboard/:eventId" element={<QuizDashboardPage />} />
            <Route path="/quiz/manage" element={<QuizzesPage />} />
            <Route path="/quiz/live/:quizId" element={<LiveQuizPage />} />
            <Route path="/quiz/results" element={<QuizResultsPage />} />
            <Route path="/quiz/results/:quizId" element={<QuizResultsPage />} />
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
          <Route element={<ProtectedRoute roles={['student']} />}>
            <Route path="/my-work" element={<StudentWorkPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['student', 'parent']} />}>
            <Route path="/my-projects" element={<ProjectActivitiesPage />} />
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
