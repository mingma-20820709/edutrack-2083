import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Group, Select, SimpleGrid, Stack, Table, Text, TextInput, Textarea, Title,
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
  assignedAt?: string;
  sessionDate?: string;
  studentIds?: string[];
  studentRecords?: Array<{ studentId: string; completion?: string; timeliness?: string; participation?: string; handwriting?: string; bookStatus?: string; remarks?: string; updatedAt?: string }>;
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
  assignedAt?: string;
  periodId?: { _id?: string; periodNumber?: number } | string;
  studentRecords?: Array<{ studentId: string; completion?: string; timeliness?: string; participation?: string; handwriting?: string; bookStatus?: string; remarks?: string; updatedAt?: string }>;
  studentIds?: string[];
  classId: { _id?: string; className: string; section: string } | string;
  subjectId: { _id?: string; name: string; code?: string } | string;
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
  const [activityKinds, setActivityKinds] = useState<Record<string, 'classwork' | 'homework'>>({});
  const [selectedActivityIds, setSelectedActivityIds] = useState<Record<string, string>>({});
  const [recordDrafts, setRecordDrafts] = useState<Record<string, Record<string, { completion: string; timeliness: string; participation: string; handwriting: string; bookStatus: string; remarks: string }>>>({});
  const [savingRecordId, setSavingRecordId] = useState<string | null>(null);
  const [recordNotice, setRecordNotice] = useState('');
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

  const saveActivityRecords = async (assignment: DailyAssignment | HomeworkQueueAssignment, students: NonNullable<PeriodEntry['students']>) => {
    const assignmentId = assignment._id;
    const draft = recordDrafts[assignmentId] ?? {};
    const assignedIds = 'studentIds' in assignment && assignment.studentIds?.length
      ? new Set(assignment.studentIds.map(String))
      : new Set(students.map((student) => student._id));
    const rows = students.filter((student) => assignedIds.has(student._id)).map((student) => {
      const existing = assignment.studentRecords?.find((record) => String(record.studentId) === student._id);
      const current = draft[student._id];
      return {
        studentId: student._id,
        completion: current?.completion ?? existing?.completion ?? 'not_completed',
        timeliness: current?.timeliness ?? existing?.timeliness ?? 'on_time',
        participation: current?.participation ?? existing?.participation ?? 'did_work',
        handwriting: current?.handwriting ?? existing?.handwriting ?? 'not_assessed',
        bookStatus: current?.bookStatus ?? existing?.bookStatus ?? 'not_required',
        remarks: current?.remarks ?? existing?.remarks ?? '',
      };
    });
    setSavingRecordId(assignmentId);
    setRecordNotice('');
    try {
      await api.patch(`/assignments/${assignmentId}/student-records`, { records: rows });
      setRecordNotice(`Saved student records for “${assignment.title}”.`);
      await load();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      setRecordNotice(Array.isArray(message) ? message.join(', ') : message || 'Student records could not be saved.');
    } finally { setSavingRecordId(null); }
  };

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
      {recordNotice && <Alert color={recordNotice.startsWith('Saved') ? 'green' : 'yellow'} mb="md">{recordNotice}</Alert>}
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
                        {(() => {
                          const periodId = typeof entry.periodId === 'string' ? entry.periodId : entry.periodId._id || '';
                          const subjectId = typeof entry.subjectId === 'string' ? entry.subjectId : entry.subjectId._id || '';
                          const periodKey = item.class._id + ':' + periodId;
                          const activityKind = activityKinds[periodKey] ?? 'classwork';
                          const periodHomework = homeworkQueue.filter((assignment) => {
                            const assignmentClassId = typeof assignment.classId === 'string' ? assignment.classId : assignment.classId._id || '';
                            const assignmentSubjectId = typeof assignment.subjectId === 'string' ? assignment.subjectId : assignment.subjectId._id || '';
                            const assignmentPeriodId = typeof assignment.periodId === 'string' ? assignment.periodId : assignment.periodId?._id || '';
                            return assignmentClassId === item.class._id && assignmentSubjectId === subjectId && assignmentPeriodId === periodId;
                          });
                          const periodClasswork = entry.assignments.filter((assignment) => assignment.kind === 'classwork');
                          const choices = activityKind === 'classwork' ? periodClasswork : periodHomework;
                          const selectedId = selectedActivityIds[periodKey] || choices[0]?._id || '';
                          const selected = choices.find((assignment) => assignment._id === selectedId);
                          const assignedIds = selected && 'studentIds' in selected && selected.studentIds?.length
                            ? new Set(selected.studentIds.map(String))
                            : null;
                          const visibleStudents = (entry.students ?? []).filter((student) => !assignedIds || assignedIds.has(student._id));
                          return <Card withBorder radius="sm" mt="sm" padding="sm">
                            <Group justify="space-between" mb="sm">
                              <div><Text fw={700} size="sm">Student performance register</Text><Text size="xs" c="dimmed">{item.class.className} · Section {item.class.section} · {subjectName(entry.subjectId)} · {periodLabel(entry.periodId)}</Text></div>
                              <Badge variant="light">{visibleStudents.length} students</Badge>
                            </Group>
                            <Group grow align="flex-end" mb="sm">
                              <Select label="Check activity" value={activityKind} onChange={(value) => {
                                const next = (value || 'classwork') as 'classwork' | 'homework';
                                setActivityKinds((current) => ({ ...current, [periodKey]: next }));
                                setSelectedActivityIds((current) => ({ ...current, [periodKey]: '' }));
                              }} data={[{ value: 'classwork', label: 'Classwork' }, { value: 'homework', label: 'Homework' }]} />
                              <Select label={activityKind === 'classwork' ? 'Today’s classwork' : 'Homework assigned in the last 7 days'} placeholder={activityKind === 'classwork' ? 'Select classwork' : 'Select homework to check'} searchable value={selectedId || null} onChange={(value) => setSelectedActivityIds((current) => ({ ...current, [periodKey]: value || '' }))} data={choices.map((activity) => ({
                                value: activity._id,
                                label: activity.title + (activity.dueAt ? ' · due ' + new Date(activity.dueAt).toLocaleDateString() : ''),
                              }))} />
                            </Group>
                            {!choices.length ? <Alert color="gray">{activityKind === 'classwork' ? 'No classwork has been assigned for this period today.' : 'No homework from the last seven days matches this class, section, subject and period.'}</Alert>
                              : !selected ? <Text size="sm" c="dimmed">Select an activity to load its student register.</Text>
                              : !visibleStudents.length ? <Text size="sm" c="dimmed">No students are assigned to this activity.</Text>
                              : <Table.ScrollContainer minWidth={1320}>
                                <Table striped highlightOnHover withTableBorder>
                                  <Table.Thead><Table.Tr>
                                    <Table.Th>Roll</Table.Th><Table.Th>Student</Table.Th><Table.Th>Admission no.</Table.Th>
                                    <Table.Th>Completion</Table.Th><Table.Th>Timeliness</Table.Th><Table.Th>Participation</Table.Th>
                                    <Table.Th>Handwriting</Table.Th><Table.Th>Book</Table.Th><Table.Th>Remarks</Table.Th>
                                  </Table.Tr></Table.Thead>
                                  <Table.Tbody>{visibleStudents.map((student) => {
                                    const saved = selected.studentRecords?.find((record) => String(record.studentId) === student._id);
                                    const draft = recordDrafts[selected._id]?.[student._id];
                                    const values = {
                                      completion: draft?.completion ?? saved?.completion ?? 'not_completed',
                                      timeliness: draft?.timeliness ?? saved?.timeliness ?? 'on_time',
                                      participation: draft?.participation ?? saved?.participation ?? 'did_work',
                                      handwriting: draft?.handwriting ?? saved?.handwriting ?? 'not_assessed',
                                      bookStatus: draft?.bookStatus ?? saved?.bookStatus ?? 'not_required',
                                      remarks: draft?.remarks ?? saved?.remarks ?? '',
                                    };
                                    const update = (field: keyof typeof values, value: string) => setRecordDrafts((current) => ({
                                      ...current,
                                      [selected._id]: { ...(current[selected._id] ?? {}), [student._id]: { ...values, [field]: value } },
                                    }));
                                    return <Table.Tr key={student._id}>
                                      <Table.Td>{student.rollNumber ?? '—'}</Table.Td>
                                      <Table.Td><Text size="sm" fw={600}>{student.name}</Text></Table.Td>
                                      <Table.Td>{student.admissionNumber}</Table.Td>
                                      <Table.Td><Select size="xs" w={145} value={values.completion} onChange={(value) => update('completion', value || 'not_completed')} data={[{ value: 'completed', label: 'Completed' }, { value: 'partial', label: 'Partially done' }, { value: 'not_completed', label: 'Not completed' }]} /></Table.Td>
                                      <Table.Td><Select size="xs" w={130} value={values.timeliness} onChange={(value) => update('timeliness', value || 'on_time')} data={[{ value: 'on_time', label: 'On time' }, { value: 'late', label: 'Late' }, { value: 'not_applicable', label: 'N/A' }]} /></Table.Td>
                                      <Table.Td><Select size="xs" w={140} value={values.participation} onChange={(value) => update('participation', value || 'did_work')} data={[{ value: 'did_work', label: 'Did work' }, { value: 'did_not_work', label: 'Did not work' }, { value: 'assisted', label: 'Needed help' }]} /></Table.Td>
                                      <Table.Td><Select size="xs" w={150} value={values.handwriting} onChange={(value) => update('handwriting', value || 'not_assessed')} data={[{ value: 'good', label: 'Good' }, { value: 'satisfactory', label: 'Satisfactory' }, { value: 'needs_improvement', label: 'Needs support' }, { value: 'not_assessed', label: 'Not assessed' }]} /></Table.Td>
                                      <Table.Td><Select size="xs" w={125} value={values.bookStatus} onChange={(value) => update('bookStatus', value || 'not_required')} data={[{ value: 'has_book', label: 'Has book' }, { value: 'no_book', label: 'No book' }, { value: 'not_required', label: 'Not required' }]} /></Table.Td>
                                      <Table.Td><TextInput size="xs" w={190} placeholder="Teacher remarks" value={values.remarks} onChange={(event) => update('remarks', event.currentTarget.value)} /></Table.Td>
                                    </Table.Tr>;
                                  })}</Table.Tbody>
                                </Table>
                              </Table.ScrollContainer>}
                            {selected && visibleStudents.length > 0 && <Group justify="space-between" mt="sm">
                              <Text size="xs" c="dimmed">Changes are saved against the selected {activityKind} and remain in the student’s learning history.</Text>
                              <Button size="sm" leftSection={<IconDeviceFloppy size={15} />} loading={savingRecordId === selected._id} onClick={() => void saveActivityRecords(selected, visibleStudents)}>Save student records</Button>
                            </Group>}
                          </Card>;
                        })()}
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
