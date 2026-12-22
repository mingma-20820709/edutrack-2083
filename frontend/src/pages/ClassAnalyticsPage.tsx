import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Group, Progress, Select, SegmentedControl,
  SimpleGrid, Stack, Table, Text, TextInput, Title,
} from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import api from '../lib/api';
import type { PaginatedResponse, SchoolClass } from '../types';

interface SubjectOption { _id: string; name: string; code: string }
interface AnalyticsMetric {
  assigned: number; submitted: number; evaluated: number; awaitingEvaluation: number;
  missing: number; late: number; marksAwarded: number; availableMarks: number;
  averagePercentage: number | null; meanAssignmentPercentage: number | null;
  interventions: { assigned: number; evaluated: number; awaitingEvaluation: number; studentsReached: number; learningAreasAddressed: number; averagePercentage: number | null };
  classworkObservations: {
    recorded: number; completed: number; partial: number; notCompleted: number; late: number;
    participated: number; didNotWork: number; missingBook: number; handwritingNeedsImprovement: number;
    completionRate: number | null;
  };
  attendance: { present: number; absent: number; late: number; leave: number; markedEntries: number } | null;
}
interface PerformanceItem {
  subject?: { name?: string; code?: string };
  topic?: { name?: string; title?: string };
  assigned: number; evaluated: number; averagePercentage: number | null;
  meanAssignmentPercentage?: number | null;
}
interface ClassAnalytics {
  class: { id: string; className: string; section: string; academicYear: string };
  period: { type: string; from: string; to: string; comparisonFrom: string; comparisonTo: string; anchorDate: string };
  summary: AnalyticsMetric;
  comparison: AnalyticsMetric;
  improvement: {
    studentsWithComparableResults: number; improved: number; declined: number; unchanged: number;
    students: Array<{ studentId: string; name: string; rollNumber?: number; currentEvaluated: number; previousEvaluated: number; currentAverage: number | null; previousAverage: number | null; change: number | null }>;
  };
  subjectPerformance: PerformanceItem[];
  topicPerformance: PerformanceItem[];
  recurringWeaknesses: Array<{ tag: string; displayTag: string; occurrences: number; affectedStudents: number; subjectCount: number; topicCount: number }>;
  dailyTrend: Array<{
    date: string; assigned: number; submitted: number; evaluated: number; evaluatedAccuracy: number | null;
    classworkObservations: number; completedClasswork: number; missingBooks: number;
    attendance: { presentOrLate: number; absent: number } | null;
  }>;
  studentsNeedingSupport: number;
}
const percent = (value: number | null | undefined) => value == null ? '—' : value.toFixed(1) + '%';

export function ClassAnalyticsPage() {
  const [searchParams] = useSearchParams();
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [classId, setClassId] = useState<string | null>(searchParams.get('classId'));
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [period, setPeriod] = useState('week');
  const [date, setDate] = useState(searchParams.get('date') || new Date().toISOString().slice(0, 10));
  const [report, setReport] = useState<ClassAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<PaginatedResponse<SchoolClass>>('/classes', { params: { page: 1, limit: 100, isActive: true } })
      .then(({ data }) => setClasses(data.data))
      .catch(() => setError('Could not load classes.'));
  }, []);

  useEffect(() => {
    if (!classId) { setSubjects([]); setSubjectId(null); return; }
    api.get<SubjectOption[]>('/academic-management/subjects', { params: { classId } })
      .then(({ data }) => setSubjects(data))
      .catch(() => setSubjects([]));
  }, [classId]);

  const load = useCallback(async () => {
    if (!classId || !date) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<ClassAnalytics>('/reports/classes/' + classId + '/analytics', {
        params: { period, date, subjectId: subjectId || undefined },
      });
      setReport(data);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || 'Class analytics could not be loaded.');
      setReport(null);
    } finally { setLoading(false); }
  }, [classId, date, period, subjectId]);

  useEffect(() => { if (classId) void load(); }, [load, classId]);

  const classOptions = classes.map((item) => ({ value: item._id, label: item.className + ' · ' + item.section }));
  const subjectOptions = subjects.map((item) => ({ value: item._id, label: item.name + (item.code ? ' (' + item.code + ')' : '') }));

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text size="sm" c="dimmed">Class learning trends · comparison · support needs</Text><Title order={2}>Class weekly & monthly analytics</Title></div>
        <Button variant="light" leftSection={<IconRefresh size={16} />} loading={loading} onClick={() => void load()}>Refresh</Button>
      </div>
      <Card withBorder radius="lg" mb="lg">
        <Stack gap="md">
          <Group grow align="end">
            <Select label="Class & section" data={classOptions} value={classId} onChange={setClassId} searchable placeholder="Select class" />
            <Select label="Subject filter" data={subjectOptions} value={subjectId} onChange={setSubjectId} searchable clearable disabled={!classId} />
            <TextInput label="Reference date" type="date" value={date} onChange={(event) => setDate(event.currentTarget.value)} />
          </Group>
          <Group justify="space-between">
            <SegmentedControl value={period} onChange={setPeriod} data={[{ label: 'Weekly', value: 'week' }, { label: 'Monthly', value: 'month' }]} />
            <Button loading={loading} disabled={!classId || !date} onClick={() => void load()}>Generate analytics</Button>
          </Group>
        </Stack>
      </Card>
      {error && <Alert color="red" title="Analytics unavailable">{error}</Alert>}
      {report && <>
        <Group justify="space-between" mb="md">
          <div><Title order={3}>{report.class.className} · Section {report.class.section}</Title><Text size="sm" c="dimmed">{report.period.from} to {report.period.to} · compared with {report.period.comparisonFrom} to {report.period.comparisonTo}</Text></div>
          <Badge color="orange">Students needing support: {report.studentsNeedingSupport}</Badge>
        </Group>
        <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }} mb="lg">
          <Card withBorder><Text size="xs" c="dimmed">Assigned</Text><Title order={2}>{report.summary.assigned}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Submitted</Text><Title order={2}>{report.summary.submitted}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Awaiting evaluation</Text><Title order={2}>{report.summary.awaitingEvaluation}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Missing</Text><Title order={2}>{report.summary.missing}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Evaluated accuracy</Text><Title order={2}>{percent(report.summary.averagePercentage)}</Title></Card>
        </SimpleGrid>
        <SimpleGrid cols={{ base: 2, sm: 4 }} mb="lg">
          <Card withBorder><Text size="xs" c="dimmed">Improved</Text><Title order={2} c="green">{report.improvement.improved}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Declined</Text><Title order={2} c="orange">{report.improvement.declined}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Unchanged</Text><Title order={2}>{report.improvement.unchanged}</Title></Card>
          <Card withBorder><Text size="xs" c="dimmed">Comparable results</Text><Title order={2}>{report.improvement.studentsWithComparableResults}</Title></Card>
        </SimpleGrid>
        <Card withBorder radius="lg" mb="lg">
          <Title order={4} mb="xs">Targeted learning support effectiveness</Title>
          <Text size="xs" c="dimmed" mb="md">Shows individual practice assigned to address a recorded learning difficulty. Results are based only on evaluated submissions; pending and awaiting-evaluation activities are not scored.</Text>
          <SimpleGrid cols={{ base: 2, sm: 5 }}>
            <Card withBorder><Text size="xs" c="dimmed">Interventions assigned</Text><Title order={2}>{report.summary.interventions.assigned}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Evaluated</Text><Title order={2}>{report.summary.interventions.evaluated}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Awaiting evaluation</Text><Title order={2}>{report.summary.interventions.awaitingEvaluation}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Students reached</Text><Title order={2}>{report.summary.interventions.studentsReached}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Learning areas addressed</Text><Title order={2}>{report.summary.interventions.learningAreasAddressed}</Title></Card>
          </SimpleGrid>
          <Group justify="space-between" mt="md">
            <Text size="sm" c="dimmed">Average targeted-practice result</Text>
            <Title order={3}>{percent(report.summary.interventions.averagePercentage)}</Title>
          </Group>
          <Text size="xs" c="dimmed" mt="xs">Compare this result with each student's before-and-after evidence in their learning profile. This class summary measures intervention activity and evaluated practice performance; it does not by itself prove that a learning difficulty has been resolved.</Text>
        </Card>
        <Card withBorder radius="lg" mb="lg">
          <Title order={4} mb="xs">Classwork observations</Title>
          <Text size="xs" c="dimmed" mb="md">Teacher-recorded completion, participation, handwriting and book observations. These measures are separate from academic marks and evaluated accuracy.</Text>
          <SimpleGrid cols={{ base: 2, sm: 4 }}>
            <Card withBorder><Text size="xs" c="dimmed">Recorded</Text><Title order={2}>{report.summary.classworkObservations.recorded}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Completed</Text><Title order={2}>{report.summary.classworkObservations.completed}</Title><Text size="xs" c="dimmed">{percent(report.summary.classworkObservations.completionRate)}</Text></Card>
            <Card withBorder><Text size="xs" c="dimmed">Not completed</Text><Title order={2}>{report.summary.classworkObservations.notCompleted}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Missing books</Text><Title order={2}>{report.summary.classworkObservations.missingBook}</Title></Card>
          </SimpleGrid>
          <Table mt="md">
            <Table.Thead><Table.Tr><Table.Th>Observation</Table.Th><Table.Th>Selected period</Table.Th><Table.Th>Previous period</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              <Table.Tr><Table.Td>Recorded classwork observations</Table.Td><Table.Td>{report.summary.classworkObservations.recorded}</Table.Td><Table.Td>{report.comparison.classworkObservations.recorded}</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>Completed</Table.Td><Table.Td>{report.summary.classworkObservations.completed}</Table.Td><Table.Td>{report.comparison.classworkObservations.completed}</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>Partially completed</Table.Td><Table.Td>{report.summary.classworkObservations.partial}</Table.Td><Table.Td>{report.comparison.classworkObservations.partial}</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>Not completed</Table.Td><Table.Td>{report.summary.classworkObservations.notCompleted}</Table.Td><Table.Td>{report.comparison.classworkObservations.notCompleted}</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>Late</Table.Td><Table.Td>{report.summary.classworkObservations.late}</Table.Td><Table.Td>{report.comparison.classworkObservations.late}</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>Missing books</Table.Td><Table.Td>{report.summary.classworkObservations.missingBook}</Table.Td><Table.Td>{report.comparison.classworkObservations.missingBook}</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>Handwriting needs improvement</Table.Td><Table.Td>{report.summary.classworkObservations.handwritingNeedsImprovement}</Table.Td><Table.Td>{report.comparison.classworkObservations.handwritingNeedsImprovement}</Table.Td></Table.Tr>
            </Table.Tbody>
          </Table>
        </Card>
        <Card withBorder radius="lg" mb="lg">
          <Title order={4} mb="sm">Period comparison</Title>
          <Table>
            <Table.Thead><Table.Tr><Table.Th>Metric</Table.Th><Table.Th>Selected period</Table.Th><Table.Th>Previous period</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              <Table.Tr><Table.Td>Evaluated accuracy</Table.Td><Table.Td>{percent(report.summary.averagePercentage)}</Table.Td><Table.Td>{percent(report.comparison.averagePercentage)}</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>Evaluated activities</Table.Td><Table.Td>{report.summary.evaluated}</Table.Td><Table.Td>{report.comparison.evaluated}</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>Homework / classwork missing</Table.Td><Table.Td>{report.summary.missing}</Table.Td><Table.Td>{report.comparison.missing}</Table.Td></Table.Tr>
              {report.summary.attendance && report.comparison.attendance && <>
                <Table.Tr><Table.Td>Present</Table.Td><Table.Td>{report.summary.attendance.present}</Table.Td><Table.Td>{report.comparison.attendance.present}</Table.Td></Table.Tr>
                <Table.Tr><Table.Td>Absent</Table.Td><Table.Td>{report.summary.attendance.absent}</Table.Td><Table.Td>{report.comparison.attendance.absent}</Table.Td></Table.Tr>
              </>}
            </Table.Tbody>
          </Table>
          {report.summary.attendance && <Text size="xs" c="dimmed" mt="xs">Attendance counts are recorded student entries; late arrivals are shown separately.</Text>}
        </Card>
        <Card withBorder radius="lg" mb="lg">
          <Title order={4} mb="md">Daily activity trend</Title>
          {report.dailyTrend.length ? <Stack gap="sm">
            {report.dailyTrend.map((item) => <div key={item.date}>
              <Group justify="space-between"><Text size="sm" fw={600}>{item.date}</Text><Text size="xs" c="dimmed">{item.evaluated} evaluated / {item.assigned} assigned · {percent(item.evaluatedAccuracy)}</Text></Group>
              <Progress value={item.assigned ? item.submitted / item.assigned * 100 : 0} size="sm" mt={4} />
              <Text size="xs" c="dimmed">{item.submitted} submitted · {item.classworkObservations} observations · {item.completedClasswork} completed · {item.missingBooks} missing books{item.attendance ? ' · ' + item.attendance.presentOrLate + ' present/late · ' + item.attendance.absent + ' absent' : ''}</Text>
            </div>)}
          </Stack> : <Text size="sm" c="dimmed">No activities were recorded in this period.</Text>}
        </Card>
        <SimpleGrid cols={{ base: 1, lg: 2 }} mb="lg">
          <Card withBorder radius="lg">
            <Title order={4} mb="sm">Subject performance</Title>
            {report.subjectPerformance.length ? <Table><Table.Thead><Table.Tr><Table.Th>Subject</Table.Th><Table.Th>Evaluated</Table.Th><Table.Th>Accuracy</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{report.subjectPerformance.map((item, index) => <Table.Tr key={index}><Table.Td>{item.subject?.name || item.subject?.code || 'Subject'}</Table.Td><Table.Td>{item.evaluated}/{item.assigned}</Table.Td><Table.Td>{percent(item.averagePercentage)}</Table.Td></Table.Tr>)}</Table.Tbody></Table> : <Text size="sm" c="dimmed">No subject results.</Text>}
          </Card>
          <Card withBorder radius="lg">
            <Title order={4} mb="sm">Topic performance</Title>
            {report.topicPerformance.length ? <Table><Table.Thead><Table.Tr><Table.Th>Topic</Table.Th><Table.Th>Evaluated</Table.Th><Table.Th>Accuracy</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{report.topicPerformance.map((item, index) => <Table.Tr key={index}><Table.Td>{item.topic?.title || item.topic?.name || 'Topic'}</Table.Td><Table.Td>{item.evaluated}/{item.assigned}</Table.Td><Table.Td>{percent(item.averagePercentage)}</Table.Td></Table.Tr>)}</Table.Tbody></Table> : <Text size="sm" c="dimmed">No topic results.</Text>}
          </Card>
        </SimpleGrid>
        <Card withBorder radius="lg" mb="lg">
          <Title order={4} mb="sm">Recurring learning difficulties</Title>
          {report.recurringWeaknesses.length ? <Table><Table.Thead><Table.Tr><Table.Th>Learning difficulty</Table.Th><Table.Th>Students affected</Table.Th><Table.Th>Recorded occurrences</Table.Th><Table.Th>Subjects</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>{report.recurringWeaknesses.map((item) => <Table.Tr key={item.tag}><Table.Td>{item.displayTag || item.tag}</Table.Td><Table.Td>{item.affectedStudents}</Table.Td><Table.Td>{item.occurrences}</Table.Td><Table.Td>{item.subjectCount}</Table.Td></Table.Tr>)}</Table.Tbody></Table> : <Text size="sm" c="dimmed">No recurring difficulties were observed during this period.</Text>}
        </Card>
        <Card withBorder radius="lg">
          <Title order={4} mb="sm">Student improvement comparison</Title>
          <Text size="xs" c="dimmed" mb="sm">Only students with evaluated work in both periods are included in the improvement counts.</Text>
          <Table.ScrollContainer minWidth={700}>
            <Table striped highlightOnHover><Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Previous average</Table.Th><Table.Th>Current average</Table.Th><Table.Th>Change</Table.Th><Table.Th>Evaluated</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{report.improvement.students.map((item) => <Table.Tr key={item.studentId}><Table.Td>{item.rollNumber ?? '—'} · {item.name}</Table.Td><Table.Td>{percent(item.previousAverage)}</Table.Td><Table.Td>{percent(item.currentAverage)}</Table.Td><Table.Td><Badge color={item.change === null ? 'gray' : item.change > 0 ? 'green' : item.change < 0 ? 'orange' : 'gray'}>{item.change === null ? 'Not comparable' : (item.change > 0 ? '+' : '') + item.change.toFixed(1) + ' pp'}</Badge></Table.Td><Table.Td>{item.currentEvaluated} / {item.previousEvaluated}</Table.Td></Table.Tr>)}</Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Card>
      </>}
      {!report && !loading && !error && <Text c="dimmed" size="sm">Select a class and generate analytics to view its trends.</Text>}
      {loading && <Text c="dimmed" size="sm">Generating class analytics…</Text>}
    </div>
  );
}
