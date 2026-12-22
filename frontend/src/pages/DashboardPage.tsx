import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  Grid,
  Group,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconBook,
  IconCalendarCheck,
  IconChartBar,
  IconClipboardCheck,
  IconSchool,
  IconUsers,
} from '@tabler/icons-react';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';

interface DailyActivity {
  _id: string; title: string; kind: 'classwork' | 'homework'; totalMarks: number;
  questions: Array<{ questionId: string }>;
  createdBy?: { _id?: string };
}
interface DailyPeriod {
  periodId: { _id?: string; periodNumber: number; startTime: string; endTime: string } | string;
  subjectId: { name: string } | string;
  teacherId: { firstName?: string; lastName?: string; userId?: { displayName?: string } } | string;
  assignments: DailyActivity[];
  isCurrentPeriod?: boolean;
  isUpcomingPeriod?: boolean;
  periodState?: 'current' | 'upcoming' | 'completed';
}
interface DailyClass {
  class: { _id: string; className: string; section: string };
  isClassTeacher: boolean;
  isFullDay: boolean;
  periods: DailyPeriod[];
  classwork: DailyActivity[];
  homework: DailyActivity[];
  students?: Array<{ _id: string; admissionNumber: string; name: string; rollNumber?: number | null }>;
}
interface DailyOverview {
  date: string; dayOfWeek: string; classes: DailyClass[];
  summary: { classes: number; periods: number; classwork: number; homework: number };
}

interface DashboardPeriod {
  from: string;
  to: string;
  days: number;
}

interface AdminDashboard {
  generatedAt: string;
  period: DashboardPeriod;
  people: { students: number; teachers: number; activeClasses: number };
  learning: {
    publishedAssignments: number;
    classwork: number;
    homework: number;
    assignedStudentSlots: number;
    submittedResponses: number;
    evaluatedResponses: number;
    awaitingEvaluation: number;
    submissionRate: number | null;
  };
  attendance: {
    present: number;
    late: number;
    absent: number;
    leave: number;
    recordedEntries: number;
    attendanceRate: number | null;
  };
  learningSupport: { activeWeaknessRecords: number; studentsNeedingSupport: number };
  assessment: { evaluatedResponsesInPeriod: number };
}

interface TeacherDashboard {
  generatedAt: string;
  period: DashboardPeriod;
  teacher: { firstName?: string; lastName?: string; employeeId?: string };
  teachingAssignments: Array<{
    class: { className?: string; section?: string };
    subject: { name?: string; code?: string };
  }>;
  summary: {
    classes: number;
    subjects: number;
    publishedAssignments: number;
    submittedResponses: number;
    awaitingEvaluation: number;
    activeWeaknessRecords: number;
    studentsNeedingSupport: number;
  };
}

type DashboardResponse = AdminDashboard | TeacherDashboard;

const adminRoles = ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager'];

function percentage(value: number | null) {
  return value === null ? '—' : `${value.toFixed(1)}%`;
}

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdminDashboard = adminRoles.includes(user?.role ?? '');
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [daily, setDaily] = useState<DailyOverview | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    api.get<DashboardResponse>(isAdminDashboard ? '/dashboard/admin' : '/dashboard/teacher')
      .then(({ data: result }) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        if (!cancelled) setError('Dashboard data could not be loaded. Please refresh and try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [isAdminDashboard, user?._id]);

  const period = data?.period;

  useEffect(() => {
    if (!user || !['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager', 'teacher', 'eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach'].includes(user.role)) return;
    let cancelled = false;
    const refreshDaily = () => {
      api.get<DailyOverview>('/dashboard/daily')
        .then(({ data: result }) => { if (!cancelled) setDaily(result); })
        .catch(() => { if (!cancelled) setDaily(null); });
    };
    refreshDaily();
    const interval = window.setInterval(refreshDaily, 60_000);
    return () => { cancelled = true; window.clearInterval(interval); };
  }, [user?._id, user?.role]);

  const periodLabel = period ? `${period.from} to ${period.to}` : 'Last 30 days';
  const renderMetric = (label: string, value: number | string, icon: typeof IconSchool, color: string, description: string) => (
    <Card key={label} radius="lg" withBorder className="metric-card">
      <Group justify="space-between" align="flex-start">
        <div>
          <Text c="dimmed" size="sm" fw={600}>{label}</Text>
          <Title order={2} mt={8}>{loading ? '—' : value}</Title>
          <Text size="xs" c="dimmed" mt="xs">{description}</Text>
        </div>
        <ThemeIcon size={46} radius="md" variant="light" color={color}>
          {(() => { const Icon = icon; return <Icon size={24} />; })()}
        </ThemeIcon>
      </Group>
    </Card>
  );

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">Academic overview · {periodLabel}</Text>
          <Title order={2}>Welcome back, {user?.displayName || user?.username || 'EduTrack user'}</Title>
        </div>
        <Badge size="lg" variant="light">{isAdminDashboard ? 'Administration' : 'Teaching'} dashboard</Badge>
      </div>

      {error && <Alert color="red" title="Unable to load dashboard">{error}</Alert>}

      {loading && !data ? (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg">
          {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} height={132} radius="lg" />)}
        </SimpleGrid>
      ) : null}


      {daily && (
        <Card radius="lg" withBorder mt="lg">
          <Group justify="space-between" mb="md">
            <div>
              <Text fw={700}>Today's periods and assigned work</Text>
              <Text size="xs" c="dimmed">{daily.dayOfWeek.toUpperCase()} · {daily.date} · {daily.summary.periods} periods · {daily.summary.classwork} classwork · {daily.summary.homework} homework</Text>
            </div>
            <Button variant="light" onClick={() => navigate('/daily-teaching')}>Open full day</Button>
          </Group>
          <Stack gap="sm">
            {daily.classes.map((classItem) => (
              <Card key={classItem.class._id} withBorder radius="md" padding="sm">
                <Group justify="space-between" mb="xs">
                  <Text fw={700}>{classItem.class.className} · {classItem.class.section}</Text>
                  <Badge color={classItem.isClassTeacher ? 'teal' : 'blue'}>{classItem.isClassTeacher ? 'Class teacher · full day' : 'Your subject periods'}</Badge>
                </Group>
                {classItem.periods.map((entry, index) => (
                  <Group key={index} justify="space-between" py={4}>
                    <div>
                      <Text size="sm" fw={600}>{typeof entry.periodId === 'string' ? 'Period' : 'P' + entry.periodId.periodNumber + ' · ' + entry.periodId.startTime}</Text>
                      <Text size="xs" c="dimmed">{typeof entry.subjectId === 'string' ? 'Subject' : entry.subjectId.name}</Text>
                      {entry.isCurrentPeriod && <Badge color="green" mt={4}>CURRENT PERIOD</Badge>}
                      {entry.isUpcomingPeriod && <Badge variant="light" color="blue" mt={4}>UP NEXT</Badge>}
                    </div>
                    <Group gap={6}>
                      {entry.assignments.map((activity) => (
                        <Group key={activity._id} gap={4}>
                          <Badge variant="light" color={activity.kind === 'homework' ? 'violet' : 'blue'}>{activity.title}</Badge>
                          {(['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator'].includes(user?.role || '') || (user?.role === 'teacher' && activity.createdBy?._id === user?._id)) && (
                            <Button size="xs" variant="subtle" onClick={() => navigate('/assignments/' + activity._id + '/submissions')}>Submissions</Button>
                          )}
                        </Group>
                      ))}
                      {!entry.assignments.length && <Text size="xs" c="dimmed">No work recorded</Text>}
                    </Group>
                  </Group>
                ))}
                {!classItem.periods.length && <Text size="xs" c="dimmed">No periods in your view today.</Text>}
                {classItem.isClassTeacher && (
                  <Card withBorder radius="md" mt="sm" p="sm">
                    <Group justify="space-between" mb="xs">
                      <Text size="sm" fw={700}>Your class roster</Text>
                      <Badge variant="light">{classItem.students?.length ?? 0} students</Badge>
                    </Group>
                    <Group gap="xs">
                      {(classItem.students ?? []).map((student) => (
                        <Badge key={student._id} variant="outline">{student.rollNumber ? `#${student.rollNumber} ` : ''}{student.name}</Badge>
                      ))}
                    </Group>
                    {!classItem.students?.length && <Text size="xs" c="dimmed">No active student enrollments found.</Text>}
                  </Card>
                )}
              </Card>
            ))}
            {!daily.classes.length && <Text size="sm" c="dimmed">No periods or class-teacher classes found for today.</Text>}
          </Stack>
        </Card>
      )}

      {data && 'people' in data && (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg">
            {renderMetric('Active students', data.people.students, IconSchool, 'blue', 'Currently enrolled students')}
            {renderMetric('Active teachers', data.people.teachers, IconUsers, 'teal', 'Teacher profiles')}
            {renderMetric('Active classes', data.people.activeClasses, IconBook, 'violet', 'Class sections')}
            {renderMetric('Students needing support', data.learningSupport.studentsNeedingSupport, IconChartBar, 'orange', 'Students with active learning weaknesses')}
          </SimpleGrid>

          <Grid mt="lg">
            <Grid.Col span={{ base: 12, md: 7 }}>
              <Card radius="lg" withBorder h="100%">
                <Group justify="space-between">
                  <div>
                    <Text fw={700}>Learning activity</Text>
                    <Text c="dimmed" size="sm">Published work and student responses</Text>
                  </div>
                  <ThemeIcon variant="light" radius="md"><IconClipboardCheck size={20} /></ThemeIcon>
                </Group>
                <SimpleGrid cols={2} mt="lg">
                  <div><Text c="dimmed" size="xs">Published assignments</Text><Title order={3}>{data.learning.publishedAssignments}</Title></div>
                  <div><Text c="dimmed" size="xs">Awaiting evaluation</Text><Title order={3}>{data.learning.awaitingEvaluation}</Title></div>
                  <div><Text c="dimmed" size="xs">Submitted responses</Text><Title order={3}>{data.learning.submittedResponses}</Title></div>
                  <div><Text c="dimmed" size="xs">Evaluated responses</Text><Title order={3}>{data.learning.evaluatedResponses}</Title></div>
                </SimpleGrid>
                <Group justify="space-between" mt="xl" mb={6}>
                  <Text size="sm" fw={600}>Submission rate</Text>
                  <Text size="sm" fw={700}>{percentage(data.learning.submissionRate)}</Text>
                </Group>
                <Progress value={data.learning.submissionRate ?? 0} color="blue" size="lg" radius="xl" />
                <Text size="xs" c="dimmed" mt="md">{data.learning.classwork} classwork activities · {data.learning.homework} homework activities</Text>
              </Card>
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 5 }}>
              <Card radius="lg" withBorder h="100%">
                <Text fw={700}>Attendance overview</Text>
                <Text c="dimmed" size="sm">Recorded attendance entries</Text>
                <Title order={2} mt="lg">{percentage(data.attendance.attendanceRate)}</Title>
                <Text size="xs" c="dimmed">Present and late entries as a share of recorded attendance</Text>
                <Progress mt="md" value={data.attendance.attendanceRate ?? 0} color="teal" size="lg" radius="xl" />
                <SimpleGrid cols={2} mt="lg">
                  <div><Text size="xs" c="dimmed">Present</Text><Title order={4}>{data.attendance.present}</Title></div>
                  <div><Text size="xs" c="dimmed">Late</Text><Title order={4}>{data.attendance.late}</Title></div>
                  <div><Text size="xs" c="dimmed">Absent</Text><Title order={4}>{data.attendance.absent}</Title></div>
                  <div><Text size="xs" c="dimmed">Leave</Text><Title order={4}>{data.attendance.leave}</Title></div>
                </SimpleGrid>
              </Card>
            </Grid.Col>
          </Grid>
          <Text c="dimmed" size="xs" mt="md">Evaluation records completed in this period: {data.assessment.evaluatedResponsesInPeriod}. Accuracy and completion metrics exclude work that has not been evaluated.</Text>
        </>
      )}

      {data && !('people' in data) && (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg">
            {renderMetric('Assigned classes', data.summary.classes, IconSchool, 'blue', 'Classes you teach')}
            {renderMetric('Subjects', data.summary.subjects, IconBook, 'teal', 'Assigned subjects')}
            {renderMetric('Published assignments', data.summary.publishedAssignments, IconCalendarCheck, 'violet', 'Recent classwork and homework')}
            {renderMetric('Students needing support', data.summary.studentsNeedingSupport, IconChartBar, 'orange', 'Students with active weaknesses')}
          </SimpleGrid>
          <Grid mt="lg">
            <Grid.Col span={{ base: 12, md: 6 }}>
              <Card radius="lg" withBorder h="100%">
                <Text fw={700}>Assessment follow-up</Text>
                <Text c="dimmed" size="sm">Recent student responses</Text>
                <SimpleGrid cols={2} mt="lg">
                  <div><Text c="dimmed" size="xs">Awaiting evaluation</Text><Title order={2}>{data.summary.awaitingEvaluation}</Title></div>
                  <div><Text c="dimmed" size="xs">Submitted</Text><Title order={2}>{data.summary.submittedResponses}</Title></div>
                  <div><Text c="dimmed" size="xs">Active weakness records</Text><Title order={2}>{data.summary.activeWeaknessRecords}</Title></div>
                </SimpleGrid>
              </Card>
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 6 }}>
              <Card radius="lg" withBorder h="100%">
                <Text fw={700}>Teaching assignments</Text>
                <Text c="dimmed" size="sm">Your active class and subject allocations</Text>
                <Stack gap="xs" mt="md">
                  {data.teachingAssignments.map((item, index) => (
                    <Group key={`${item.class?.className}-${item.class?.section}-${item.subject?.code}-${index}`} justify="space-between">
                      <Text size="sm" fw={600}>{item.class?.className} {item.class?.section}</Text>
                      <Badge variant="light">{item.subject?.name || item.subject?.code || 'Subject'}</Badge>
                    </Group>
                  ))}
                  {!data.teachingAssignments.length && <Text size="sm" c="dimmed">No active teaching allocations found.</Text>}
                </Stack>
              </Card>
            </Grid.Col>
          </Grid>
        </>
      )}
    </div>
  );
}
