import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Group, SimpleGrid, Stack, Text, TextInput, Title,
} from '@mantine/core';
import { IconCalendarClock, IconClipboardList, IconRefresh } from '@tabler/icons-react';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';

interface PeriodRef { _id?: string; periodNumber: number; startTime: string; endTime: string; sessionType?: string }
interface SubjectRef { _id?: string; name: string; code?: string }
interface TeacherRef { _id?: string; employeeId?: string; firstName?: string; middleName?: string; lastName?: string; userId?: { _id?: string; displayName?: string; username?: string } }
interface DailyAssignment {
  _id: string;
  title: string;
  kind: 'classwork' | 'homework' | 'project';
  status: string;
  dueAt?: string;
  sessionDate?: string;
  totalMarks: number;
  questions?: Array<{ questionId: string }>;
  instructions?: string;
  dueAt?: string;
  createdBy?: { _id?: string; displayName?: string; username?: string };
}
interface PeriodEntry {
  dayOfWeek: string;
  periodId: PeriodRef | string;
  subjectId: SubjectRef | string;
  teacherId: TeacherRef | string;
  assignments: DailyAssignment[];
  projects?: DailyAssignment[];
  isCurrentPeriod?: boolean;
  isUpcomingPeriod?: boolean;
  periodState?: 'current' | 'upcoming' | 'completed';
}
interface DailyClass {
  class: { _id: string; className: string; section: string; classTeacherId?: { displayName?: string; username?: string } | string };
  isClassTeacher: boolean;
  isFullDay: boolean;
  periods: PeriodEntry[];
  classwork: DailyAssignment[];
  homework: DailyAssignment[];
  currentPeriodId?: string | null;
  students?: Array<{ _id: string; admissionNumber: string; name: string; rollNumber?: number | null }>;
}
interface DailyOverview {
  date: string;
  dayOfWeek: string;
  accessScope: string;
  classes: DailyClass[];
  summary: { classes: number; periods: number; classwork: number; homework: number };
}

function teacherName(value: TeacherRef | string) {
  if (typeof value === 'string') return 'Teacher';
  return value.userId?.displayName || [value.firstName, value.middleName, value.lastName].filter(Boolean).join(' ') || value.employeeId || 'Teacher';
}
function subjectName(value: SubjectRef | string) {
  return typeof value === 'string' ? 'Subject' : value.name;
}
function periodLabel(value: PeriodRef | string) {
  return typeof value === 'string' ? 'Period' : 'Period ' + value.periodNumber + ' · ' + value.startTime + '–' + value.endTime;
}

export function DailyTeachingOverviewPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [date, setDate] = useState(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu' }).format(new Date()));
  const [data, setData] = useState<DailyOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data: result } = await api.get<DailyOverview>('/dashboard/daily', { params: { date } });
      setData(result);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      const message = response.response?.data?.message;
      setError(message || 'The daily teaching overview could not be loaded.');
    } finally { setLoading(false); }
  }, [date]);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => { void load(); }, 60_000);
    return () => window.clearInterval(interval);
  }, [load]);

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Timetable · classwork · homework</Text><Title order={2}>Daily teaching overview</Title></div>
        <Group>
          <TextInput type="date" value={date} onChange={(event) => setDate(event.currentTarget.value)} />
          <Button variant="light" leftSection={<IconRefresh size={16} />} onClick={() => void load()}>Refresh</Button>
        </Group>
      </div>
      {error && <Alert color="red" title="Unable to load daily overview">{error}</Alert>}
      {data && (
        <>
          <SimpleGrid cols={{ base: 2, sm: 4 }} mb="lg">
            <Card withBorder radius="lg"><Text size="xs" c="dimmed">Classes in view</Text><Title order={2}>{data.summary.classes}</Title></Card>
            <Card withBorder radius="lg"><Text size="xs" c="dimmed">Scheduled periods</Text><Title order={2}>{data.summary.periods}</Title></Card>
            <Card withBorder radius="lg"><Text size="xs" c="dimmed">Classwork given</Text><Title order={2}>{data.summary.classwork}</Title></Card>
            <Card withBorder radius="lg"><Text size="xs" c="dimmed">Homework assigned</Text><Title order={2}>{data.summary.homework}</Title></Card>
          </SimpleGrid>
          <Text size="sm" c="dimmed" mb="md">{data.dayOfWeek.toUpperCase()} · {data.date} · {data.accessScope === 'school' ? 'Whole-school view' : 'Your teaching periods and class-teacher classes'}</Text>
          <Stack gap="lg">
            {data.classes.map((item) => (
              <Card key={item.class._id} withBorder radius="lg">
                <Group justify="space-between" align="flex-start" mb="md">
                  <div>
                    <Title order={3}>{item.class.className} · Section {item.class.section}</Title>
                    <Text size="xs" c="dimmed">{item.isClassTeacher ? 'Class teacher overview · full day' : data.accessScope === 'school' ? 'School overview · full day' : 'Your subject periods'}</Text>
                  </div>
                  <Group gap="xs">
                    {(item.isClassTeacher || ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator'].includes(user?.role || '')) && <Button size="xs" variant="light" onClick={() => navigate('/class-daily-performance?classId=' + item.class._id + '&date=' + date)}>Student performance</Button>}
                    <Badge color={item.isClassTeacher ? 'teal' : data.accessScope === 'school' ? 'violet' : 'blue'}>{item.isClassTeacher ? 'Class teacher' : data.accessScope === 'school' ? 'Administrator view' : 'Subject teacher'}</Badge>
                  </Group>
                </Group>
                {item.periods.length ? (
                  <Stack gap="sm">
                    {item.periods.map((entry, index) => (
                      <Card key={String(typeof entry.periodId === 'string' ? entry.periodId : entry.periodId._id) + '-' + index} withBorder radius="md" padding="sm">
                        <Group justify="space-between" align="flex-start">
                          <div>
                            <Group gap="xs"><Text fw={700}>{periodLabel(entry.periodId)}</Text>{entry.isCurrentPeriod && <Badge color="green">Current period</Badge>}{entry.isUpcomingPeriod && <Badge color="blue" variant="light">Upcoming</Badge>}</Group>
                            <Text size="sm">{subjectName(entry.subjectId)}</Text>
                            <Text size="xs" c="dimmed">{teacherName(entry.teacherId)}</Text>
                          </div>
                          <Stack align="flex-end" gap={6}>
                            <Badge variant="light">{entry.assignments.length + (entry.projects?.length ?? 0)} activities</Badge>
                            {(() => {
                              const isAcademicStaff = ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator'].includes(user?.role || '');
                              const isAssignedTeacher = typeof entry.teacherId !== 'string' && typeof entry.teacherId.userId === 'object' && entry.teacherId.userId?._id === user?._id;
                              const periodId = typeof entry.periodId === 'string' ? entry.periodId : entry.periodId._id || '';
                              const subjectId = typeof entry.subjectId === 'string' ? entry.subjectId : entry.subjectId._id || '';
                              const sessionType = typeof entry.periodId === 'string' ? 'regular' : entry.periodId.sessionType || 'regular';
                              const canCreate = isAcademicStaff || (user?.role === 'teacher' && isAssignedTeacher);
                              return canCreate && periodId && subjectId && date === new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu' }).format(new Date())
                                ? <Button size="xs" variant="light" onClick={() => navigate(`/assignments?classId=${item.class._id}&subjectId=${subjectId}&periodId=${periodId}&sessionType=${sessionType}&date=${date}&kind=classwork`)}>Give work for this period</Button>
                                : null;
                            })()}
                          </Stack>
                        </Group>
                        {(entry.assignments.length > 0 || (entry.projects?.length ?? 0) > 0) && (
                          <Stack gap={6} mt="sm">
                            {entry.assignments.map((assignment) => (
                              <Group key={assignment._id} justify="space-between" wrap="nowrap">
                                <Group gap="xs"><IconClipboardList size={16}/><div><Text size="sm" fw={600}>{assignment.title}</Text><Text size="xs" c="dimmed">{assignment.questions?.length ?? 0} questions · {assignment.totalMarks} marks</Text></div></Group>
                                <Group gap="xs">
                                  <Badge color={assignment.kind === 'homework' ? 'violet' : 'blue'}>{assignment.kind}</Badge>
                                  {(['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator'].includes(user?.role || '') || (user?.role === 'teacher' && assignment.createdBy?._id === user?._id)) && <Button size="xs" variant="subtle" onClick={() => navigate('/assignments/' + assignment._id + '/submissions')}>Submissions</Button>}
                                </Group>
                              </Group>
                            ))}
                            {(entry.projects ?? []).map(project => (
                              <Group key={project._id} justify="space-between" wrap="nowrap">
                                <Group gap="xs"><IconBook size={16}/><div><Text size="sm" fw={600}>{project.title}</Text><Text size="xs" c="dimmed">Project · Due {project.dueAt ? new Date(project.dueAt).toLocaleDateString() : '—'}</Text></div></Group>
                                <Badge color="teal">Project</Badge>
                              </Group>
                            ))}
                          </Stack>
                        )}
                        {!entry.assignments.length && !(entry.projects?.length ?? 0) && <Text size="xs" c="dimmed" mt="sm">No activities recorded for this period.</Text>}
                      </Card>
                    ))}
                  </Stack>
                ) : <Alert color="gray" icon={<IconCalendarClock size={16} />}>No published timetable periods found for this class on this day.</Alert>}
                {item.isClassTeacher && (
                  <Card withBorder radius="md" mt="md" padding="sm">
                    <Group justify="space-between" mb="xs">
                      <Text fw={700} size="sm">Class roster</Text>
                      <Badge variant="light">{item.students?.length ?? 0} students</Badge>
                    </Group>
                    {item.students?.length ? (
                      <Stack gap={4}>
                        {item.students.map((student) => (
                          <Group key={student._id} justify="space-between">
                            <Text size="sm">{student.rollNumber ? `#${student.rollNumber} · ` : ''}{student.name}</Text>
                            <Text size="xs" c="dimmed">{student.admissionNumber}</Text>
                          </Group>
                        ))}
                      </Stack>
                    ) : <Text size="xs" c="dimmed">No active student enrollments found for this class.</Text>}
                  </Card>
                )}
                <Group mt="md">
                  <Badge variant="outline">{item.classwork.length} classwork activities today</Badge>
                  <Badge variant="outline">{item.homework.length} homework activities assigned today</Badge>
                </Group>
              </Card>
            ))}
            {!data.classes.length && !loading && <Alert color="blue" title="No classes to display">No class periods or class-teacher classes were found for this date.</Alert>}
          </Stack>
        </>
      )}
      {loading && !data && <Text c="dimmed">Loading daily timetable and teaching activity…</Text>}
    </div>
  );
}
