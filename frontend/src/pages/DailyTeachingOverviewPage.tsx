import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Group, Select, SimpleGrid, Stack, Table, Text, TextInput, Title,
} from '@mantine/core';
import { IconBook, IconCalendarClock, IconClipboardList, IconRefresh, IconDeviceFloppy } from '@tabler/icons-react';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';

interface PeriodRef { _id?: string; periodNumber: number; startTime: string; endTime: string; sessionType?: string }
interface SubjectRef { _id?: string; name: string; code?: string }
interface TeacherRef { _id?: string; employeeId?: string; firstName?: string; middleName?: string; lastName?: string; userId?: { _id?: string; displayName?: string; username?: string } }
interface DailyAssignment {
  _id: string;
  title: string;
  kind: 'classwork' | 'homework' | 'project';
  activityType?: 'practical' | 'project';
  status: string;
  dueAt?: string;
  sessionDate?: string;
  totalMarks?: number;
  questions?: Array<{ questionId: string }>;
  instructions?: string;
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
  students?: Array<{ _id: string; admissionNumber: string; name: string; rollNumber?: number | null; activityRecords?: Array<{ assignmentId: string; title: string; kind: 'classwork' | 'homework'; completion: string; timeliness: string; participation: string; handwriting: string; bookStatus: string; remarks?: string }> }>;
}
type AttendanceValue = 'present' | 'absent' | 'late' | 'leave';
interface StudentActivitySummary {
  classwork: { assigned: number; submitted: number; evaluated: number; awaitingEvaluation: number; inProgress: number; notStarted: number };
  homework: { assigned: number; submitted: number; evaluated: number; awaitingEvaluation: number; inProgress: number; notStarted: number };
  projects: { assigned: number; submitted: number; reviewed: number; returned: number; notSubmitted: number };
}
interface DailyClass {
  class: { _id: string; className: string; section: string; classTeacherId?: { displayName?: string; username?: string } | string };
  isClassTeacher: boolean;
  isFullDay: boolean;
  periods: PeriodEntry[];
  classwork: DailyAssignment[];
  homework: DailyAssignment[];
  currentPeriodId?: string | null;
  students?: Array<{ _id: string; admissionNumber: string; name: string; rollNumber?: number | null; attendanceStatus?: AttendanceValue | null; attendanceRemarks?: string | null; activitySummary?: StudentActivitySummary }>;
  attendance?: { present: number; late: number; absent: number; leave: number; unmarked: number; total: number; isMarked: boolean; updatedAt?: string | null } | null;
}
interface HomeworkQueueAssignment {
  _id: string; title: string; dueAt?: string; totalMarks: number;
  questions?: Array<{ questionId: string }>;
  studentIds?: string[];
  studentRecords?: Array<{ studentId: string; updatedAt?: string; questionObservations?: Array<{ questionId: string }> }>;
  classId: { className: string; section: string } | string;
  subjectId: { name: string; code?: string } | string;
}
interface DailyOverview {
  date: string;
  dayOfWeek: string;
  accessScope: string;
  classes: DailyClass[];
  summary: { classes: number; periods: number; classwork: number; homework: number; attendance?: { present: number; late: number; absent: number; leave: number; unmarked: number; total: number } };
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
  const [homeworkQueue, setHomeworkQueue] = useState<HomeworkQueueAssignment[]>([]);
  const [homeworkQueueLoading, setHomeworkQueueLoading] = useState(false);
  const [homeworkSearch, setHomeworkSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attendanceDrafts, setAttendanceDrafts] = useState<Record<string, Record<string, AttendanceValue | ''>>>({});
  const [savingClassId, setSavingClassId] = useState<string | null>(null);
  const [attendanceNotice, setAttendanceNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data: result } = await api.get<DailyOverview>('/dashboard/daily', { params: { date } });
      setData(result);
      setAttendanceDrafts(Object.fromEntries(result.classes.map((item) => [item.class._id, Object.fromEntries((item.students ?? []).map((student) => [student._id, student.attendanceStatus ?? '']))])));
      setHomeworkQueueLoading(true);
      try {
        const selectedDay = new Date(date + 'T00:00:00.000Z');
        selectedDay.setUTCDate(selectedDay.getUTCDate() - 7);
        const dueFrom = selectedDay.toISOString();
        const dueTo = date + 'T23:59:59.999Z';
        const { data: queue } = await api.get<{ data: HomeworkQueueAssignment[] }>('/assignments/homework-check-queue', {
          params: { page: 1, limit: 100, dueFrom, dueTo },
        });
        setHomeworkQueue(queue.data);
      } catch {
        setHomeworkQueue([]);
      } finally { setHomeworkQueueLoading(false); }
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      const message = response.response?.data?.message;
      setError(message || 'The daily teaching overview could not be loaded.');
    } finally { setLoading(false); }
  }, [date]);

  const saveAttendance = async (item: DailyClass) => {
    const students = item.students ?? [];
    const draft = attendanceDrafts[item.class._id] ?? {};
    if (!students.length || students.some((student) => !draft[student._id])) {
      setAttendanceNotice('Choose an attendance status for every student before saving.');
      return;
    }
    setSavingClassId(item.class._id);
    setAttendanceNotice('');
    try {
      await api.put(`/daily-records/classes/${item.class._id}`, {
        date,
        entries: students.map((student) => ({ studentId: student._id, status: draft[student._id] })),
      });
      setAttendanceNotice(`Attendance saved for ${item.class.className} · Section ${item.class.section}.`);
      await load();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      setAttendanceNotice(response.response?.data?.message || 'Attendance could not be saved.');
    } finally { setSavingClassId(null); }
  };

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => { void load(); }, 60_000);
    return () => window.clearInterval(interval);
  }, [load]);

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Timetable · classwork · homework</Text><Title order={2}>Daily Activities</Title></div>
        <Group>
          <TextInput type="date" value={date} onChange={(event) => setDate(event.currentTarget.value)} />
          <Button variant="light" leftSection={<IconRefresh size={16} />} onClick={() => void load()}>Refresh</Button>
        </Group>
      </div>
      {error && <Alert color="red" title="Unable to load daily overview">{error}</Alert>}
      {attendanceNotice && <Alert color={attendanceNotice.includes('saved for') ? 'green' : 'yellow'} mb="md">{attendanceNotice}</Alert>}
      {data && (
        <>
          <SimpleGrid cols={{ base: 2, sm: 5 }} mb="lg">
            <Card withBorder radius="lg"><Text size="xs" c="dimmed">Classes in view</Text><Title order={2}>{data.summary.classes}</Title></Card>
            <Card withBorder radius="lg"><Text size="xs" c="dimmed">Scheduled periods</Text><Title order={2}>{data.summary.periods}</Title></Card>
            <Card withBorder radius="lg"><Text size="xs" c="dimmed">Classwork given</Text><Title order={2}>{data.summary.classwork}</Title></Card>
            <Card withBorder radius="lg"><Text size="xs" c="dimmed">Homework assigned</Text><Title order={2}>{data.summary.homework}</Title></Card>
            <Card withBorder radius="lg"><Text size="xs" c="dimmed">Attendance marked</Text><Title order={2}>{data.summary.attendance?.total ? data.summary.attendance.present + data.summary.attendance.late + data.summary.attendance.absent + data.summary.attendance.leave : 0}<Text span size="sm" c="dimmed"> / {data.summary.attendance?.total ?? 0}</Text></Title></Card>
          </SimpleGrid>
          <Text size="sm" c="dimmed" mb="md">{data.dayOfWeek.toUpperCase()} · {data.date} · {data.accessScope === 'school' ? 'Whole-school view' : 'Your teaching periods and class-teacher classes'}</Text>
          <Card withBorder radius="lg" mb="lg">
            <Group justify="space-between" mb="md">
              <div><Title order={3}>Homework to check</Title><Text size="xs" c="dimmed">Published homework due during the selected day and previous seven days.</Text></div>
              <Badge color="violet">{homeworkQueue.length} assignments</Badge>
            </Group>
            {homeworkQueueLoading ? <Text size="sm" c="dimmed">Loading homework checking queue…</Text> : homeworkQueue.length ? (
              <Stack gap="xs">
                <TextInput value={homeworkSearch} onChange={(event) => setHomeworkSearch(event.currentTarget.value)} placeholder="Filter by title, class, section or subject" size="sm" />
                {homeworkQueue.filter((assignment) => {
                  const classLabel = typeof assignment.classId === 'string' ? assignment.classId : assignment.classId.className + ' ' + assignment.classId.section;
                  const subjectLabel = typeof assignment.subjectId === 'string' ? assignment.subjectId : assignment.subjectId.name;
                  return (assignment.title + ' ' + classLabel + ' ' + subjectLabel).toLowerCase().includes(homeworkSearch.trim().toLowerCase());
                }).map((assignment) => {
                  const className = typeof assignment.classId === 'string' ? assignment.classId : assignment.classId.className + ' · ' + assignment.classId.section;
                  const subject = typeof assignment.subjectId === 'string' ? assignment.subjectId : assignment.subjectId.name;
                  return <Group key={assignment._id} justify="space-between" wrap="nowrap" p="xs" style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}>
                    <div><Text size="sm" fw={600}>{assignment.title}</Text><Text size="xs" c="dimmed">{className} · {subject} · {assignment.questions?.length ?? 0} questions · {assignment.totalMarks} marks</Text><Text size="xs" c="dimmed">Due {assignment.dueAt ? new Date(assignment.dueAt).toLocaleString() : 'No due date'}</Text></div>
                    <Button size="xs" variant="light" onClick={() => navigate('/assignments/' + assignment._id + '/submissions')}>Check students</Button>
                  </Group>;
                })}
              </Stack>
            ) : <Text size="sm" c="dimmed">No published homework is due in this seven-day review window.</Text>}
          </Card>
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
                              return canCreate && periodId && subjectId
                                ? <Group gap={6}>
                                    <Button size="xs" variant="light" onClick={() => navigate(`/assignments?classId=${item.class._id}&subjectId=${subjectId}&periodId=${periodId}&sessionType=${sessionType}&date=${date}&kind=classwork`)}>Give classwork</Button>
                                    <Button size="xs" variant="light" color="violet" onClick={() => navigate(`/assignments?classId=${item.class._id}&subjectId=${subjectId}&periodId=${periodId}&sessionType=${sessionType}&date=${date}&kind=homework`)}>Give homework</Button>
                                  </Group>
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
                                  {(['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator'].includes(user?.role || '') || (user?.role === 'teacher' && typeof entry.teacherId !== 'string' && typeof entry.teacherId.userId === 'object' && entry.teacherId.userId?._id === user?._id)) && <Button size="xs" variant="subtle" onClick={() => navigate('/assignments/' + assignment._id + '/submissions')}>Submissions</Button>}
                                </Group>
                              </Group>
                            ))}
                            {(entry.projects ?? []).map(project => (
                              <Group key={project._id} justify="space-between" wrap="nowrap">
                                <Group gap="xs"><IconBook size={16}/><div><Text size="sm" fw={600}>{project.title}</Text><Text size="xs" c="dimmed">{project.activityType ?? 'project'} · Due {project.dueAt ? new Date(project.dueAt).toLocaleDateString() : '—'}</Text></div></Group>
                                <Badge color="teal">Project</Badge>
                              </Group>
                            ))}
                          </Stack>
                        )}
                        {!entry.assignments.length && !(entry.projects?.length ?? 0) && <Text size="xs" c="dimmed" mt="sm">No activities recorded for this period.</Text>}
                        <Card withBorder radius="sm" mt="sm" padding="xs">
                          <Group justify="space-between" mb="xs"><Text fw={700} size="sm">Period student performance register</Text><Badge variant="light">{entry.students?.length ?? 0} students</Badge></Group>
                          {entry.students?.length ? <Table.ScrollContainer minWidth={1050}>
                            <Table striped highlightOnHover withTableBorder>
                              <Table.Thead><Table.Tr><Table.Th>Roll</Table.Th><Table.Th>Student</Table.Th><Table.Th>Admission no.</Table.Th><Table.Th>Activity</Table.Th><Table.Th>Completion</Table.Th><Table.Th>Timeliness</Table.Th><Table.Th>Participation</Table.Th><Table.Th>Handwriting</Table.Th><Table.Th>Book</Table.Th><Table.Th>Register</Table.Th></Table.Tr></Table.Thead>
                              <Table.Tbody>{entry.students.map((student) => {
                                const records = student.activityRecords ?? [];
                                return records.length ? records.map((record) => <Table.Tr key={student._id + '-' + record.assignmentId}>
                                  <Table.Td>{student.rollNumber ?? '—'}</Table.Td><Table.Td>{student.name}</Table.Td><Table.Td>{student.admissionNumber}</Table.Td><Table.Td><Text size="xs" fw={600}>{record.title}</Text><Badge size="xs" variant="light">{record.kind}</Badge></Table.Td>
                                  <Table.Td>{record.completion.replaceAll('_', ' ')}</Table.Td><Table.Td>{record.timeliness.replaceAll('_', ' ')}</Table.Td><Table.Td>{record.participation.replaceAll('_', ' ')}</Table.Td><Table.Td>{record.handwriting.replaceAll('_', ' ')}</Table.Td><Table.Td>{record.bookStatus.replaceAll('_', ' ')}</Table.Td>
                                  <Table.Td><Button size="xs" variant="light" onClick={() => navigate('/assignments/' + record.assignmentId + '/submissions')}>Open register</Button></Table.Td>
                                </Table.Tr>) : <Table.Tr key={student._id}><Table.Td>{student.rollNumber ?? '—'}</Table.Td><Table.Td>{student.name}</Table.Td><Table.Td>{student.admissionNumber}</Table.Td><Table.Td colSpan={7}><Text size="xs" c="dimmed">No classwork/homework assigned in this period.</Text></Table.Td></Table.Tr>;
                              })}</Table.Tbody>
                            </Table>
                          </Table.ScrollContainer> : <Text size="sm" c="dimmed">No active students are enrolled in this class section.</Text>}
                        </Card>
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
                      <Table.ScrollContainer minWidth={920}>
                        <Table striped highlightOnHover withTableBorder>
                          <Table.Thead>
                            <Table.Tr>
                              <Table.Th>Roll</Table.Th>
                              <Table.Th>Student</Table.Th>
                              <Table.Th>Admission no.</Table.Th>
                              <Table.Th>Classwork</Table.Th>
                              <Table.Th>Homework</Table.Th>
                              <Table.Th>Projects</Table.Th>
                              <Table.Th>Attendance</Table.Th>
                            </Table.Tr>
                          </Table.Thead>
                          <Table.Tbody>
                            {item.students.map((student) => (
                              <Table.Tr key={student._id}>
                                <Table.Td>{student.rollNumber ?? '—'}</Table.Td>
                                <Table.Td><Text size="sm" fw={500}>{student.name}</Text></Table.Td>
                                <Table.Td><Text size="xs" c="dimmed">{student.admissionNumber}</Text></Table.Td>
                                <Table.Td>{student.activitySummary ? (
                                  <Stack gap={2}>
                                    <Text size="sm">{student.activitySummary.classwork.submitted}/{student.activitySummary.classwork.assigned} submitted</Text>
                                    <Text size="xs" c="dimmed">{student.activitySummary.classwork.evaluated} evaluated · {student.activitySummary.classwork.awaitingEvaluation} awaiting · {student.activitySummary.classwork.notStarted} not started</Text>
                                  </Stack>
                                ) : '—'}</Table.Td>
                                <Table.Td>{student.activitySummary ? (
                                  <Stack gap={2}>
                                    <Text size="sm">{student.activitySummary.homework.submitted}/{student.activitySummary.homework.assigned} submitted</Text>
                                    <Text size="xs" c="dimmed">{student.activitySummary.homework.evaluated} evaluated · {student.activitySummary.homework.awaitingEvaluation} awaiting · {student.activitySummary.homework.notStarted} not started</Text>
                                  </Stack>
                                ) : '—'}</Table.Td>
                                <Table.Td>{student.activitySummary ? <Text size="sm">{student.activitySummary.projects.submitted}/{student.activitySummary.projects.assigned} submitted</Text> : '—'}</Table.Td>
                                <Table.Td>
                                  <Select
                                    aria-label={`Attendance for ${student.name}`}
                                    size="xs"
                                    w={132}
                                    placeholder="Not marked"
                                    value={attendanceDrafts[item.class._id]?.[student._id] || null}
                                    data={[{ value: 'present', label: 'Present' }, { value: 'late', label: 'Late' }, { value: 'absent', label: 'Absent' }, { value: 'leave', label: 'Leave' }]}
                                    onChange={(value) => setAttendanceDrafts((current) => ({ ...current, [item.class._id]: { ...(current[item.class._id] ?? {}), [student._id]: (value || '') as AttendanceValue | '' } }))}
                                  />
                                </Table.Td>
                              </Table.Tr>
                            ))}
                          </Table.Tbody>
                        </Table>
                      </Table.ScrollContainer>
                    ) : <Text size="xs" c="dimmed">No active student enrollments found for this class.</Text>}
                    {item.attendance && <Group gap="xs" mt="sm" wrap="wrap">
                      <Badge color="green">Present {item.attendance.present}</Badge><Badge color="yellow">Late {item.attendance.late}</Badge><Badge color="red">Absent {item.attendance.absent}</Badge><Badge color="blue">Leave {item.attendance.leave}</Badge><Badge color="gray">Unmarked {item.attendance.unmarked}</Badge>
                    </Group>}
                    {item.isClassTeacher && <Group justify="flex-end" mt="sm"><Button size="sm" leftSection={<IconDeviceFloppy size={15} />} loading={savingClassId === item.class._id} disabled={!item.students?.length || (item.students ?? []).some((student) => !attendanceDrafts[item.class._id]?.[student._id])} onClick={() => void saveAttendance(item)}>Save daily attendance</Button></Group>}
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
