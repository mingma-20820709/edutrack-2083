import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Group, Progress, Select, SimpleGrid, Stack,
  Table, Text, TextInput, Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { IconDownload, IconPrinter } from '@tabler/icons-react';
import type { PaginatedResponse, SchoolClass } from '../types';

interface SubjectOption { _id: string; name: string; code: string }
interface WorkMetrics {
  assigned: number; submitted: number; evaluated: number; awaitingEvaluation: number;
  missing: number; pending: number; late: number; marksAwarded: number;
  availableMarks: number; averagePercentage: number | null;
}
interface ClassProgressReport {
  class: { id: string; className: string; section: string; academicYear: string };
  period: { from: string; to: string; days: number };
  pagination: { page: number; limit: number; total: number; pages: number };
  summary: {
    classwork: WorkMetrics; homework: WorkMetrics; assigned: number; submitted: number;
    evaluated: number; awaitingEvaluation: number; missing: number; pending: number;
    late: number; marksAwarded: number; availableMarks: number; averagePercentage: number | null;
    studentCount: number; studentsWithEvaluatedWork: number;
    classworkObservations: {
      recorded: number; completed: number; partial: number; notCompleted: number; late: number;
      missingBook: number; handwritingNeedsImprovement: number; completionRate: number | null;
    };
  };
  students: Array<{
    student: { id: string; admissionNumber: string; name: string; rollNumber?: number };
    summary: {
      overall: WorkMetrics;
      classworkObservations: { recorded: number; completed: number; partial: number; notCompleted: number; late: number; missingBook: number; handwritingNeedsImprovement: number; completionRate: number | null };
    };
  }>;
}
interface StudentProgressReport {
  student: { id: string; admissionNumber: string; name: string; class: { className: string; section: string; academicYear: string } };
  period: { from: string; to: string; days: number };
  summary: {
    overall: WorkMetrics;
    classwork: WorkMetrics;
    homework: WorkMetrics;
    bySubject: Array<{ subject: { name: string; code: string }; assigned: number; evaluated: number; averagePercentage: number | null }>;
    byTopic: Array<{ topic: { title: string }; assigned: number; evaluated: number; averagePercentage: number | null }>;
    attendance: { markedDays: number; present: number; late: number; absent: number; leave: number } | null;
    classworkObservations: {
      recorded: number; completed: number; partial: number; notCompleted: number; late: number;
      participated: number; didNotWork: number; goodHandwriting: number;
      handwritingNeedsImprovement: number; missingBook: number; completionRate: number | null;
      history: Array<{
        assignmentId: string; title: string; date: string; completion: string; timeliness: string;
        participation: string; handwriting: string; bookStatus: string; remarks?: string;
      }>;
    };
    handwriting: { assessments: number; averageLevel: number | null };
    basicSkills: { observations: number; trends: Array<{ skillKey: string; skillName: string; change: number; observations: Array<{ level: number; observedAt: string; evidence?: string; nextStep?: string }> }> };
    weaknesses: { observed: number; active: number; improving: number; resolved: number };
    discipline: { total: number; positive: number; concerns: number; followUpRequired: number; resolved: number };
  };
  work: Array<{
    assignmentId: string; title: string; kind: string; status: string; dueAt?: string;
    evaluation: { marksAwarded: number; totalMarks: number; percentage: number; feedback?: string; nextSteps?: string } | null;
  }>;
  weaknesses: Array<{ tag: string; displayTag?: string; occurrenceCount: number; status: string }>;
}
const pct = (value: number | null) => value === null ? '—' : value.toFixed(1) + '%';

function downloadCsv(filename: string, rows: Array<Array<string | number | null | undefined>>) {
  const csv = rows.map((row) => row.map((value) => '"' + String(value ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function ProgressReportsPage() {
  const navigate = useNavigate();
  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [classId, setClassId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [from, setFrom] = useState(monthAgo);
  const [to, setTo] = useState(today);
  const [classReport, setClassReport] = useState<ClassProgressReport | null>(null);
  const [studentReport, setStudentReport] = useState<StudentProgressReport | null>(null);
  const [loadingClass, setLoadingClass] = useState(false);
  const [loadingStudent, setLoadingStudent] = useState(false);

  useEffect(() => {
    api.get<PaginatedResponse<SchoolClass>>('/classes', { params: { page: 1, limit: 100, isActive: true } })
      .then(({ data }) => setClasses(data.data))
      .catch(() => notifications.show({ title: 'Classes unavailable', message: 'Could not load classes.', color: 'red' }));
  }, []);

  useEffect(() => {
    if (!classId) { setSubjects([]); setSubjectId(null); return; }
    setSubjectId(null);
    api.get<SubjectOption[]>('/academic-management/subjects', { params: { classId } })
      .then(({ data }) => setSubjects(data))
      .catch(() => setSubjects([]));
  }, [classId]);

  const loadClassReport = useCallback(async (page = 1) => {
    if (!classId) return;
    setLoadingClass(true);
    setStudentReport(null);
    try {
      const { data } = await api.get<ClassProgressReport>('/reports/classes/' + classId + '/progress', {
        params: { from, to, page, limit: 20, subjectId: subjectId || undefined },
      });
      setClassReport(data);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Class report unavailable', message: response.response?.data?.message || 'Could not generate the class report.', color: 'red' });
    } finally { setLoadingClass(false); }
  }, [classId, from, to, subjectId]);

  const loadStudentReport = async (id: string) => {
    setLoadingStudent(true);
    try {
      const { data } = await api.get<StudentProgressReport>('/reports/students/' + id + '/progress', {
        params: { from, to, subjectId: subjectId || undefined },
      });
      setStudentReport(data);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Student report unavailable', message: response.response?.data?.message || 'Could not generate the student report.', color: 'red' });
    } finally { setLoadingStudent(false); }
  };

  const exportClassReport = () => {
    if (!classReport) return;
    const rows: Array<Array<string | number | null | undefined>> = [
      ['Class progress report'],
      ['Class', classReport.class.className + ' ' + classReport.class.section],
      ['Academic year', classReport.class.academicYear],
      ['Period', classReport.period.from + ' to ' + classReport.period.to],
      [],
      ['Student', 'Admission number', 'Assigned', 'Submitted', 'Evaluated', 'Awaiting evaluation', 'Missing', 'Late', 'Average percentage'],
      ...classReport.students.map((item) => [
        item.student.name, item.student.admissionNumber, item.summary.overall.assigned,
        item.summary.overall.submitted, item.summary.overall.evaluated,
        item.summary.overall.awaitingEvaluation, item.summary.overall.missing,
        item.summary.overall.late, item.summary.overall.averagePercentage,
      ]),
    ];
    downloadCsv('edutrack-class-progress-' + classReport.class.className + '-' + classReport.class.section + '.csv', rows);
  };

  const exportStudentReport = () => {
    if (!studentReport) return;
    const rows: Array<Array<string | number | null | undefined>> = [
      ['Student progress report'],
      ['Student', studentReport.student.name],
      ['Admission number', studentReport.student.admissionNumber],
      ['Class', studentReport.student.class.className + ' ' + studentReport.student.class.section],
      ['Period', studentReport.period.from + ' to ' + studentReport.period.to],
      [],
      ['Overall', 'Assigned', studentReport.summary.overall.assigned],
      ['Overall', 'Submitted', studentReport.summary.overall.submitted],
      ['Overall', 'Evaluated', studentReport.summary.overall.evaluated],
      ['Overall', 'Awaiting evaluation', studentReport.summary.overall.awaitingEvaluation],
      ['Overall', 'Missing', studentReport.summary.overall.missing],
      ['Overall', 'Late', studentReport.summary.overall.late],
      ['Overall', 'Average percentage', studentReport.summary.overall.averagePercentage],
      [],
      ['Classwork observations', 'Recorded', studentReport.summary.classworkObservations.recorded],
      ['Classwork observations', 'Completed', studentReport.summary.classworkObservations.completed],
      ['Classwork observations', 'Partially completed', studentReport.summary.classworkObservations.partial],
      ['Classwork observations', 'Not completed', studentReport.summary.classworkObservations.notCompleted],
      ['Classwork observations', 'Late', studentReport.summary.classworkObservations.late],
      ['Classwork observations', 'Missing book', studentReport.summary.classworkObservations.missingBook],
      [],
      ['Classwork activity', 'Date', 'Completion', 'Timeliness', 'Participation', 'Handwriting', 'Book', 'Remarks'],
      ...studentReport.summary.classworkObservations.history.map((item) => [
        item.title, item.date.slice(0, 10), item.completion, item.timeliness, item.participation,
        item.handwriting, item.bookStatus, item.remarks,
      ]),
      [],
      ['Subject', 'Assigned', 'Evaluated', 'Average percentage'],
      ...studentReport.summary.bySubject.map((item) => [item.subject?.name || item.subject?.code || 'Subject', item.assigned, item.evaluated, item.averagePercentage]),
      [],
      ['Topic', 'Assigned', 'Evaluated', 'Average percentage'],
      ...studentReport.summary.byTopic.map((item) => [item.topic?.title || 'Topic', item.assigned, item.evaluated, item.averagePercentage]),
      [],
      ['Activity', 'Type', 'Status', 'Marks awarded', 'Available marks', 'Percentage', 'Feedback', 'Next steps'],
      ...studentReport.work.map((item) => [
        item.title, item.kind, item.status, item.evaluation?.marksAwarded,
        item.evaluation?.totalMarks, item.evaluation?.percentage,
        item.evaluation?.feedback, item.evaluation?.nextSteps,
      ]),
    ];
    downloadCsv('edutrack-student-progress-' + studentReport.student.admissionNumber + '.csv', rows);
  };

  const classOptions = classes.map((item) => ({ value: item._id, label: item.className + ' · ' + item.section }));
  const subjectOptions = subjects.map((item) => ({ value: item._id, label: item.name + ' (' + item.code + ')' }));

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Analytics & reporting</Text><Title order={2}>Student progress reports</Title></div>
        <Group className="no-print">
          {classId && <Button variant="light" onClick={() => navigate('/class-analytics?classId=' + classId + '&date=' + to)}>Weekly / monthly analytics</Button>}
          {classReport && <Button variant="light" leftSection={<IconDownload size={16} />} onClick={exportClassReport}>Export class CSV</Button>}
          {studentReport && <Button variant="light" leftSection={<IconDownload size={16} />} onClick={exportStudentReport}>Export student CSV</Button>}
          {(classReport || studentReport) && <Button variant="default" leftSection={<IconPrinter size={16} />} onClick={() => window.print()}>Print / Save PDF</Button>}
        </Group>
      </div>
      <Card withBorder radius="lg" mb="lg">
        <Group grow align="end">
          <Select label="Class & section" data={classOptions} value={classId} onChange={setClassId} searchable placeholder="Select class" />
          <Select label="Subject filter (optional)" data={subjectOptions} value={subjectId} onChange={setSubjectId} searchable clearable disabled={!classId} />
          <TextInput type="date" label="From" value={from} onChange={(event) => setFrom(event.currentTarget.value)} />
          <TextInput type="date" label="To" value={to} onChange={(event) => setTo(event.currentTarget.value)} />
          <Button loading={loadingClass} disabled={!classId || !from || !to} onClick={() => void loadClassReport(1)}>Generate report</Button>
        </Group>
      </Card>

      {classReport && (
        <>
          <Group justify="space-between" mb="md">
            <div><Title order={3}>{classReport.class.className} · {classReport.class.section}</Title><Text size="sm" c="dimmed">{classReport.period.from} to {classReport.period.to} · {classReport.summary.studentCount} students</Text></div>
            <Badge variant="light">{classReport.summary.studentsWithEvaluatedWork} with evaluated work</Badge>
          </Group>
          <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }} mb="lg">
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Assigned</Text><Title order={3}>{classReport.summary.assigned}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Submitted</Text><Title order={3}>{classReport.summary.submitted}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Awaiting evaluation</Text><Title order={3}>{classReport.summary.awaitingEvaluation}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Missing</Text><Title order={3}>{classReport.summary.missing}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Evaluated average</Text><Title order={3}>{pct(classReport.summary.averagePercentage)}</Title></Card>
          </SimpleGrid>
          <Card withBorder radius="lg" mb="lg">
            <Title order={4} mb="xs">Classwork observation summary</Title>
            <Text size="xs" c="dimmed" mb="md">Counts cover students on the current report page. These teacher observations are separate from marks and answer accuracy.</Text>
            <SimpleGrid cols={{ base: 2, sm: 4 }}>
              <Card withBorder><Text size="xs" c="dimmed">Recorded</Text><Title order={3}>{classReport.summary.classworkObservations.recorded}</Title></Card>
              <Card withBorder><Text size="xs" c="dimmed">Completed</Text><Title order={3}>{classReport.summary.classworkObservations.completed}</Title><Text size="xs" c="dimmed">{pct(classReport.summary.classworkObservations.completionRate)}</Text></Card>
              <Card withBorder><Text size="xs" c="dimmed">Not completed</Text><Title order={3}>{classReport.summary.classworkObservations.notCompleted}</Title></Card>
              <Card withBorder><Text size="xs" c="dimmed">Missing books</Text><Title order={3}>{classReport.summary.classworkObservations.missingBook}</Title></Card>
            </SimpleGrid>
            <Title order={4} mb="md">Class performance by work type</Title>
            <SimpleGrid cols={{ base: 1, md: 2 }}>
              {(['classwork', 'homework'] as const).map((kind) => (
                <div key={kind}>
                  <Group justify="space-between"><Text fw={600} tt="capitalize">{kind}</Text><Text fw={700}>{pct(classReport.summary[kind].averagePercentage)}</Text></Group>
                  <Progress value={classReport.summary[kind].averagePercentage ?? 0} mt="xs" />
                  <Text size="xs" c="dimmed" mt="xs">{classReport.summary[kind].evaluated} evaluated / {classReport.summary[kind].assigned} assigned · {classReport.summary[kind].missing} missing</Text>
                </div>
              ))}
            </SimpleGrid>
          </Card>
          <Card withBorder radius="lg" mb="lg">
            <Group justify="space-between" mb="md"><Title order={4}>Student results</Title><Text size="xs" c="dimmed">Select a student to view the full report</Text></Group>
            <Table.ScrollContainer minWidth={1050}>
              <Table striped highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Assigned</Table.Th><Table.Th>Evaluated</Table.Th><Table.Th>Awaiting</Table.Th><Table.Th>Missing</Table.Th><Table.Th>Average</Table.Th><Table.Th>Classwork recorded</Table.Th><Table.Th>Completed</Table.Th><Table.Th>Missing books</Table.Th><Table.Th /></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {classReport.students.map((item) => (
                    <Table.Tr key={item.student.id}>
                      <Table.Td><Text fw={600} size="sm">{item.student.name}</Text><Text size="xs" c="dimmed">{item.student.admissionNumber}</Text></Table.Td>
                      <Table.Td>{item.summary.overall.assigned}</Table.Td><Table.Td>{item.summary.overall.evaluated}</Table.Td>
                      <Table.Td>{item.summary.overall.awaitingEvaluation}</Table.Td><Table.Td>{item.summary.overall.missing}</Table.Td>
                      <Table.Td>{pct(item.summary.overall.averagePercentage)}</Table.Td>
                      <Table.Td>{item.summary.classworkObservations.recorded}</Table.Td>
                      <Table.Td>{item.summary.classworkObservations.completed}</Table.Td>
                      <Table.Td>{item.summary.classworkObservations.missingBook}</Table.Td>
                      <Table.Td><Group gap={4} wrap="nowrap"><Button size="xs" variant="light" loading={loadingStudent} onClick={() => void loadStudentReport(item.student.id)}>View</Button><Button size="xs" variant="subtle" onClick={() => navigate('/learning-profile/' + item.student.id)}>Full profile</Button></Group></Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
            <Group justify="space-between" mt="md">
              <Text size="xs" c="dimmed">Page {classReport.pagination.page} of {Math.max(classReport.pagination.pages, 1)} · {classReport.pagination.total} students</Text>
              <Group gap="xs">
                <Button size="xs" variant="default" disabled={classReport.pagination.page <= 1 || loadingClass} onClick={() => void loadClassReport(classReport.pagination.page - 1)}>Previous</Button>
                <Button size="xs" variant="default" disabled={classReport.pagination.page >= classReport.pagination.pages || loadingClass} onClick={() => void loadClassReport(classReport.pagination.page + 1)}>Next</Button>
              </Group>
            </Group>
          </Card>
        </>
      )}

      {studentReport && (
        <Card withBorder radius="lg">
          <Group justify="space-between" mb="md">
            <div><Title order={3}>{studentReport.student.name}</Title><Text size="sm" c="dimmed">Admission {studentReport.student.admissionNumber} · {studentReport.student.class.className} {studentReport.student.class.section}</Text></div>
            <Button variant="subtle" size="xs" onClick={() => setStudentReport(null)}>Close report</Button>
          </Group>
          <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }}>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Overall average</Text><Title order={3}>{pct(studentReport.summary.overall.averagePercentage)}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Evaluated</Text><Title order={3}>{studentReport.summary.overall.evaluated}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Awaiting check</Text><Title order={3}>{studentReport.summary.overall.awaitingEvaluation}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Missing</Text><Title order={3}>{studentReport.summary.overall.missing}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Late</Text><Title order={3}>{studentReport.summary.overall.late}</Title></Card>
          </SimpleGrid>
          <Title order={4} mt="lg" mb="sm">Subject performance</Title>
          <Table.ScrollContainer minWidth={560}>
            <Table striped><Table.Thead><Table.Tr><Table.Th>Subject</Table.Th><Table.Th>Assigned</Table.Th><Table.Th>Evaluated</Table.Th><Table.Th>Average</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{studentReport.summary.bySubject.map((item, index) => <Table.Tr key={index}><Table.Td>{item.subject?.name || item.subject?.code || 'Subject'}</Table.Td><Table.Td>{item.assigned}</Table.Td><Table.Td>{item.evaluated}</Table.Td><Table.Td>{pct(item.averagePercentage)}</Table.Td></Table.Tr>)}</Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          <Title order={4} mt="lg" mb="sm">Topic performance</Title>
          <Table.ScrollContainer minWidth={560}>
            <Table striped>
              <Table.Thead><Table.Tr><Table.Th>Topic</Table.Th><Table.Th>Assigned</Table.Th><Table.Th>Evaluated</Table.Th><Table.Th>Average</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{studentReport.summary.byTopic.map((item, index) => (
                <Table.Tr key={index}><Table.Td>{item.topic?.title || 'Topic'}</Table.Td><Table.Td>{item.assigned}</Table.Td><Table.Td>{item.evaluated}</Table.Td><Table.Td>{pct(item.averagePercentage)}</Table.Td></Table.Tr>
              ))}</Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          <Title order={4} mt="lg" mb="sm">Basic learning skill trends</Title>
          {studentReport.summary.basicSkills.trends.length ? (
            <Stack gap="xs">
              {studentReport.summary.basicSkills.trends.map((trend) => {
                const latest = trend.observations[trend.observations.length - 1];
                return (
                  <Group key={trend.skillKey} justify="space-between">
                    <div><Text size="sm" fw={600}>{trend.skillName}</Text><Text size="xs" c="dimmed">{latest?.evidence || latest?.nextStep || 'No evidence note'}</Text></div>
                    <Badge color={trend.change > 0 ? 'green' : trend.change < 0 ? 'orange' : 'gray'}>{trend.change > 0 ? '+' : ''}{trend.change} level</Badge>
                  </Group>
                );
              })}
            </Stack>
          ) : <Text size="sm" c="dimmed">No basic skill trends recorded in this period.</Text>}
          <Title order={4} mt="lg" mb="sm">Recent work</Title>
          <Table.ScrollContainer minWidth={620}>
            <Table striped><Table.Thead><Table.Tr><Table.Th>Activity</Table.Th><Table.Th>Type</Table.Th><Table.Th>Status</Table.Th><Table.Th>Marks</Table.Th><Table.Th>Feedback</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{studentReport.work.map((item) => <Table.Tr key={item.assignmentId}><Table.Td>{item.title}</Table.Td><Table.Td>{item.kind}</Table.Td><Table.Td><Badge color={item.status === 'evaluated' ? 'green' : item.status === 'missing' ? 'red' : 'blue'}>{item.status.replaceAll('_', ' ')}</Badge></Table.Td><Table.Td>{item.evaluation ? item.evaluation.marksAwarded + ' / ' + item.evaluation.totalMarks : '—'}</Table.Td><Table.Td>{item.evaluation?.feedback || '—'}</Table.Td></Table.Tr>)}</Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          <Title order={4} mt="lg" mb="sm">Classwork observations (separate from marks)</Title>
          <Text size="xs" c="dimmed" mb="sm">These are teacher observations about completion, participation, handwriting and materials. They do not change answer scores or academic accuracy.</Text>
          <SimpleGrid cols={{ base: 2, sm: 4 }} mb="md">
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Activities recorded</Text><Title order={3}>{studentReport.summary.classworkObservations.recorded}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Completed</Text><Title order={3}>{studentReport.summary.classworkObservations.completed}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Not completed</Text><Title order={3}>{studentReport.summary.classworkObservations.notCompleted}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Missing book</Text><Title order={3}>{studentReport.summary.classworkObservations.missingBook}</Title></Card>
          </SimpleGrid>
          {studentReport.summary.classworkObservations.history.length > 0 ? (
            <Table.ScrollContainer minWidth={900}>
              <Table striped>
                <Table.Thead><Table.Tr><Table.Th>Date</Table.Th><Table.Th>Activity</Table.Th><Table.Th>Completion</Table.Th><Table.Th>Participation</Table.Th><Table.Th>Handwriting</Table.Th><Table.Th>Book</Table.Th><Table.Th>Remarks</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>{studentReport.summary.classworkObservations.history.map((item) => (
                  <Table.Tr key={item.assignmentId}>
                    <Table.Td>{item.date.slice(0, 10)}</Table.Td><Table.Td>{item.title}</Table.Td>
                    <Table.Td>{item.completion.replaceAll('_', ' ')}</Table.Td>
                    <Table.Td>{item.participation.replaceAll('_', ' ')}</Table.Td>
                    <Table.Td>{item.handwriting.replaceAll('_', ' ')}</Table.Td>
                    <Table.Td>{item.bookStatus.replaceAll('_', ' ')}</Table.Td><Table.Td>{item.remarks || '—'}</Table.Td>
                  </Table.Tr>
                ))}</Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          ) : <Text size="sm" c="dimmed">No classwork observations were recorded in this period.</Text>}
          <SimpleGrid cols={{ base: 2, sm: 4 }} mt="lg">
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Active weaknesses</Text><Title order={3}>{studentReport.summary.weaknesses.active}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Handwriting average</Text><Title order={3}>{studentReport.summary.handwriting.averageLevel ?? '—'}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Skill observations</Text><Title order={3}>{studentReport.summary.basicSkills.observations}</Title></Card>
            <Card withBorder radius="md"><Text size="xs" c="dimmed">Discipline concerns</Text><Title order={3}>{studentReport.summary.discipline.concerns}</Title></Card>
          </SimpleGrid>
          {studentReport.summary.attendance && (
            <Text size="sm" c="dimmed" mt="lg">Attendance: {studentReport.summary.attendance.present} present · {studentReport.summary.attendance.absent} absent · {studentReport.summary.attendance.late} late · {studentReport.summary.attendance.leave} leave</Text>
          )}
          <Title order={4} mt="lg" mb="sm">Learning areas to practise</Title>
          {studentReport.weaknesses.map((item) => <Badge key={item.tag} mr="xs" mb="xs" color="orange" variant="light">{item.displayTag || item.tag} · {item.occurrenceCount}</Badge>)}
          {!studentReport.weaknesses.length && <Text size="sm" c="dimmed">No learning weaknesses recorded in this period.</Text>}
        </Card>
      )}
      {loadingStudent && <Alert color="blue" mt="md">Generating student report…</Alert>}
    </div>
  );
}
