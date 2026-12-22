import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Group, SimpleGrid, Stack, Table, Text, TextInput, Title } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import api from '../lib/api';

interface WorkItem {
  assignmentId: string;
  title: string;
  status: string;
  isLate: boolean;
  evaluation?: { totalMarks: number; marksAwarded: number; percentage: number };
}
interface StudentRow {
  student: { _id: string; admissionNumber: string; firstName: string; middleName?: string; lastName: string; rollNumber?: number };
  attendance: { status: string } | null;
  classwork: WorkItem[];
  homework: WorkItem[];
  weaknesses: Array<{ displayTag?: string; tag: string; status: string; occurrenceCount: number }>;
  learningSkills: Array<{ skillName: string; level: number }>;
  handwriting: Array<{ overallLevel: number }>;
  summary: { assignments: number; submitted: number; evaluated: number; awaitingEvaluation: number; missingHomework: number; lateSubmissions: number; evaluatedMarks: number; marksAwarded: number; evaluatedAccuracy: number | null };
}
interface ClassworkAnalytics {
  class: { id: string; className: string; section: string; academicYear: string };
  period: { from: string; to: string };
  summary: { activities: number; assignedStudentActivities: number; recordsCaptured: number; completed: number; incomplete: number; completionRate: number | null; late: number; missingBook: number; bookRequired: number; handwritingNeedsImprovement: number; handwritingAssessed: number };
  students: Array<{ student: { _id: string; admissionNumber: string; firstName: string; middleName?: string; lastName: string }; activitiesAssigned: number; recordsCaptured: number; completed: number; incomplete: number; completionRate: number | null; late: number; missingBook: number; bookRequired: number; handwritingNeedsImprovement: number; handwritingAssessed: number; goodHandwriting: number }>;
}
interface ClassDailyData {
  date: string;
  class: { _id: string; className: string; section: string };
  pagination: { page: number; limit: number; total: number; pages: number };
  summary: { students: number; present: number; absent: number; withoutAttendanceRecord: number; classwork: number; homework: number; submitted: number; awaitingEvaluation: number; missingHomework: number; evaluated: number; evaluatedMarks: number; marksAwarded: number; evaluatedAccuracy: number | null; studentsNeedingSupport: number };
  students: StudentRow[];
}

export function ClassDailyPerformancePage() {
  const [searchParams] = useSearchParams();
  const [date, setDate] = useState(searchParams.get('date') || new Date().toISOString().slice(0, 10));
  const [classId] = useState(searchParams.get('classId') || '');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ClassDailyData | null>(null);
  const [classworkAnalytics, setClassworkAnalytics] = useState<ClassworkAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!classId) { setError('A class must be selected from the daily teaching overview.'); return; }
    setLoading(true);
    setError('');
    try {
      const fromDate = new Date(date + 'T00:00:00.000Z');
      fromDate.setUTCDate(fromDate.getUTCDate() - 29);
      const [response, analytics] = await Promise.all([
        api.get<ClassDailyData>('/daily-records/classes/' + classId + '/learning', { params: { date, page, limit: 50 } }),
        api.get<ClassworkAnalytics>('/dashboard/classes/' + classId + '/classwork-analytics', { params: { from: fromDate.toISOString().slice(0, 10), to: date } }),
      ]);
      setData(response.data);
      setClassworkAnalytics(analytics.data);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || 'The class daily performance report could not be loaded.');
      setData(null);
      setClassworkAnalytics(null);
    } finally { setLoading(false); }
  }, [classId, date, page]);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text size="sm" c="dimmed">Class teacher · daily learning overview</Text><Title order={2}>Class daily performance</Title></div>
        <Group><TextInput type="date" value={date} onChange={(event) => { setDate(event.currentTarget.value); setPage(1); }} /><Button variant="light" leftSection={<IconRefresh size={16} />} onClick={() => void load()}>Refresh</Button></Group>
      </div>
      {error && <Alert color="red" title="Unable to load report">{error}</Alert>}
      {data && <>
        <Title order={3} mb="md">{data.class.className} · Section {data.class.section}</Title>
        <SimpleGrid cols={{ base: 2, sm: 4 }} mb="lg">
          <Card withBorder><Text size="xs" c="dimmed">Students</Text><Title order={2}>{data.summary.students}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Present / late</Text><Title order={2}>{data.summary.present}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Absent</Text><Title order={2}>{data.summary.absent}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">No attendance</Text><Title order={2}>{data.summary.withoutAttendanceRecord}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Classwork activities</Text><Title order={2}>{data.summary.classwork}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Homework activities</Text><Title order={2}>{data.summary.homework}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Awaiting evaluation</Text><Title order={2}>{data.summary.awaitingEvaluation}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Missing homework</Text><Title order={2}>{data.summary.missingHomework}</Title></Card>
        </SimpleGrid>
        {classworkAnalytics && <Card withBorder radius="lg" mb="lg">
          <Group justify="space-between" mb="md">
            <div><Title order={3}>Classwork performance comparison</Title><Text size="xs" c="dimmed">30-day window ending {date}. Only saved observations are included.</Text></div>
            <Badge variant="light">{classworkAnalytics.summary.activities} activities</Badge>
          </Group>
          <SimpleGrid cols={{ base: 2, sm: 4 }} mb="md">
            <Card withBorder><Text size="xs" c="dimmed">Completion rate</Text><Title order={3}>{classworkAnalytics.summary.completionRate === null ? '—' : classworkAnalytics.summary.completionRate + '%'}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Records captured</Text><Title order={3}>{classworkAnalytics.summary.recordsCaptured}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Missing book</Text><Title order={3}>{classworkAnalytics.summary.missingBook}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Handwriting support</Text><Title order={3}>{classworkAnalytics.summary.handwritingNeedsImprovement}</Title></Card>
          </SimpleGrid>
          <Title order={4} mb="xs">Student comparison</Title>
          <Table.ScrollContainer minWidth={900}>
            <Table striped highlightOnHover>
              <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Recorded</Table.Th><Table.Th>Completion</Table.Th><Table.Th>Incomplete</Table.Th><Table.Th>Late</Table.Th><Table.Th>Missing book</Table.Th><Table.Th>Handwriting support</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{classworkAnalytics.students.map((row) => <Table.Tr key={row.student._id}>
                <Table.Td><Text size="sm" fw={600}>{[row.student.firstName, row.student.middleName, row.student.lastName].filter(Boolean).join(' ')}</Text><Text size="xs" c="dimmed">{row.student.admissionNumber}</Text></Table.Td>
                <Table.Td>{row.recordsCaptured} / {row.activitiesAssigned}</Table.Td>
                <Table.Td>{row.completionRate === null ? '—' : row.completionRate + '%'}</Table.Td>
                <Table.Td>{row.incomplete}</Table.Td><Table.Td>{row.late}</Table.Td>
                <Table.Td>{row.missingBook} / {row.bookRequired}</Table.Td>
                <Table.Td>{row.handwritingNeedsImprovement} / {row.handwritingAssessed}</Table.Td>
              </Table.Tr>)}</Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Card>}
        <Group mb="md" gap="xs">
          <Badge color="orange">Students needing support: {data.summary.studentsNeedingSupport}</Badge>
          <Badge color="blue">Submitted: {data.summary.submitted}</Badge>
          <Badge color="green">Evaluated: {data.summary.evaluated}</Badge>
          <Badge color="gray">Evaluated accuracy: {data.summary.evaluatedAccuracy === null ? '—' : data.summary.evaluatedAccuracy + '%'}</Badge>
        </Group>
        <Card withBorder>
          <Group justify="space-between" mb="md"><Title order={4}>Student-by-student performance</Title><Text size="xs" c="dimmed">Only evaluated work contributes to accuracy.</Text></Group>
          {data.students.length ? <Table.ScrollContainer minWidth={1050}>
            <Table striped highlightOnHover>
              <Table.Thead><Table.Tr><Table.Th>Roll / Student</Table.Th><Table.Th>Attendance</Table.Th><Table.Th>Classwork</Table.Th><Table.Th>Homework</Table.Th><Table.Th>Submitted</Table.Th><Table.Th>Awaiting check</Table.Th><Table.Th>Missing</Table.Th><Table.Th>Marks</Table.Th><Table.Th>Accuracy</Table.Th><Table.Th>Support needs</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{data.students.map((row) => {
                const name = [row.student.firstName, row.student.middleName, row.student.lastName].filter(Boolean).join(' ');
                return <Table.Tr key={row.student._id}>
                  <Table.Td><Text fw={600}>{row.student.rollNumber ?? '—'} · {name}</Text><Text size="xs" c="dimmed">{row.student.admissionNumber}</Text></Table.Td>
                  <Table.Td><Badge color={row.attendance?.status === 'present' ? 'green' : row.attendance?.status === 'late' ? 'yellow' : row.attendance?.status === 'absent' ? 'red' : 'gray'}>{row.attendance?.status || 'not recorded'}</Badge></Table.Td>
                  <Table.Td>{row.classwork.length}</Table.Td><Table.Td>{row.homework.length}</Table.Td>
                  <Table.Td>{row.summary.submitted}</Table.Td><Table.Td>{row.summary.awaitingEvaluation}</Table.Td><Table.Td>{row.summary.missingHomework}</Table.Td>
                  <Table.Td>{row.summary.evaluatedMarks ? row.summary.marksAwarded + ' / ' + row.summary.evaluatedMarks : '—'}</Table.Td>
                  <Table.Td>{row.summary.evaluatedAccuracy === null ? '—' : row.summary.evaluatedAccuracy + '%'}</Table.Td>
                  <Table.Td>{row.weaknesses.filter((item) => item.status === 'active').length ? <Stack gap={2}>{row.weaknesses.filter((item) => item.status === 'active').slice(0, 3).map((item) => <Text key={item.tag} size="xs">{item.displayTag || item.tag}</Text>)}</Stack> : <Text size="xs" c="dimmed">No active flags</Text>}</Table.Td>
                </Table.Tr>;
              })}</Table.Tbody>
            </Table>
          </Table.ScrollContainer> : <Text c="dimmed" size="sm">No active students found in this class.</Text>}
          <Group justify="space-between" mt="md">
            <Text size="xs" c="dimmed">Page {data.pagination.page} of {Math.max(1, data.pagination.pages)} · {data.pagination.total} students</Text>
            <Group><Button size="xs" variant="default" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</Button><Button size="xs" variant="default" disabled={page >= data.pagination.pages || loading} onClick={() => setPage((value) => value + 1)}>Next</Button></Group>
          </Group>
        </Card>
      </>}
    </div>
  );
}
