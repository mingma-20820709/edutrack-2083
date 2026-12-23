import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Group, Loader, Modal, Select, SimpleGrid, Stack,
  Table, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { IconRefresh, IconClipboardPlus } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import type { PaginatedResponse, SchoolClass } from '../types';

interface LearningSignal {
  key: string;
  category: string;
  title: string;
  evidence: string[];
  recommendation: string;
  subjectId?: string;
  severity: 'review' | 'priority_review';
}
interface FlaggedStudent {
  student: { id: string; name: string; rollNumber?: number; admissionNumber?: string };
  signals: LearningSignal[];
  priority: 'review' | 'priority_review';
  signalCount: number;
}
interface LearningSignalsReport {
  class: { id: string; className: string; section: string; academicYear: string };
  periodDays: number;
  generatedAt: string;
  summary: {
    studentsReviewed: number;
    studentsFlagged: number;
    priorityReviews: number;
    recurringConceptSignals: number;
    foundationalSkillSignals: number;
    classworkPatternSignals: number;
  };
  students: FlaggedStudent[];
  guidance: string;
}

const categoryLabel = (category: string) => ({
  recurring_concept_error: 'Repeated concept concern',
  foundational_skill: 'Foundational skill',
  classwork_completion_pattern: 'Classwork completion pattern',
  classwork_participation_pattern: 'Classwork participation pattern',
}[category] || category.replaceAll('_', ' '));

export function LearningSignalsPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [classId, setClassId] = useState<string | null>(null);
  const [days, setDays] = useState<string>('60');
  const [report, setReport] = useState<LearningSignalsReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [classLoading, setClassLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<{ student: FlaggedStudent['student']; signal: LearningSignal } | null>(null);
  const [focus, setFocus] = useState('');
  const [strategy, setStrategy] = useState<string>('guided_practice');
  const [activities, setActivities] = useState('');
  const [reviewAt, setReviewAt] = useState(() => { const date = new Date(); date.setDate(date.getDate() + 7); return date.toISOString().slice(0, 10); });
  const [teacherNote, setTeacherNote] = useState('');
  const [savingIntervention, setSavingIntervention] = useState(false);

  useEffect(() => {
    api.get<PaginatedResponse<SchoolClass>>('/classes', { params: { page: 1, limit: 100, isActive: true } })
      .then(({ data }) => setClasses(data.data))
      .catch(() => setError('Could not load the accessible class list.'))
      .finally(() => setClassLoading(false));
  }, []);

  const load = useCallback(async () => {
    if (!classId) {
      setReport(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<LearningSignalsReport>('/reports/learning-signals', {
        params: { classId, days },
      });
      setReport(data);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || 'Learning-support signals could not be loaded.');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [classId, days]);

  useEffect(() => { void load(); }, [load]);

  const openIntervention = (student: FlaggedStudent['student'], signal: LearningSignal) => {
    setSelected({ student, signal });
    setFocus(signal.title);
    setStrategy(signal.category === 'recurring_concept_error' ? 'reteach' : signal.category === 'classwork_completion_pattern' ? 'scaffolded_tasks' : 'guided_practice');
    setActivities(signal.recommendation);
    setTeacherNote('');
  };

  const saveIntervention = async () => {
    if (!selected || !report || !selected.signal.subjectId) return;
    const activityList = activities.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
    if (!focus.trim() || activityList.length === 0 || !reviewAt) {
      notifications.show({ title: 'Complete the intervention details', message: 'Add a focus, at least one activity and a review date.', color: 'yellow' });
      return;
    }
    setSavingIntervention(true);
    try {
      const { data: confirmed } = await api.post<{ id: string }>('/weaknesses/confirm-signal', {
        studentId: selected.student.id,
        classId: report.class.id,
        subjectId: selected.signal.subjectId,
        category: selected.signal.category,
        focus: focus.trim(),
      });
      await api.post('/weaknesses/' + confirmed.id + '/support-plan/interventions', {
        signalCategory: selected.signal.category,
        focus: focus.trim(),
        strategy,
        activities: activityList.slice(0, 8),
        reviewAt: new Date(reviewAt + 'T12:00:00').toISOString(),
        teacherNote: teacherNote.trim() || undefined,
      });
      notifications.show({ title: 'Intervention recorded', message: 'The signal is now teacher-confirmed and the learning-support activity has been added to the student plan.', color: 'green' });
      setSelected(null);
      await load();
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not save intervention', message: response.response?.data?.message || 'Please review the details and try again.', color: 'red' });
    } finally {
      setSavingIntervention(false);
    }
  };

  const classOptions = classes.map((item) => ({
    value: item._id,
    label: item.className + ' · ' + item.section + ' · ' + item.academicYear,
  }));

  return <>
    <Modal opened={!!selected} onClose={() => setSelected(null)} title="Confirm signal and plan learning support" size="lg">
      {selected && <>
        <Text size="sm" c="dimmed" mb="sm">{selected.student.name} · {categoryLabel(selected.signal.category)}</Text>
        <Alert color="blue" mb="md">Creating this activity confirms that you have reviewed the signal and decided that additional teaching support is appropriate. It does not create a diagnosis.</Alert>
        <Stack gap="sm">
          <TextInput label="Learning focus" value={focus} onChange={(event) => setFocus(event.currentTarget.value)} maxLength={240} required />
          <Select label="Teaching strategy" value={strategy} onChange={(value) => setStrategy(value || 'guided_practice')} data={[
            { value: 'reteach', label: 'Reteach the concept' },
            { value: 'guided_practice', label: 'Guided practice' },
            { value: 'small_group', label: 'Small-group support' },
            { value: 'worked_examples', label: 'Worked examples' },
            { value: 'visual_materials', label: 'Visual or concrete materials' },
            { value: 'scaffolded_tasks', label: 'Scaffolded tasks / smaller steps' },
            { value: 'diagnostic_check', label: 'Short diagnostic check' },
            { value: 'other', label: 'Other teacher-selected strategy' },
          ]} />
          <Textarea label="Planned activities (one per line)" description="You can edit the suggested activity. Add up to eight activities." minRows={3} value={activities} onChange={(event) => setActivities(event.currentTarget.value)} required />
          <TextInput type="date" label="Review date" value={reviewAt} onChange={(event) => setReviewAt(event.currentTarget.value)} required />
          <Textarea label="Teacher note (optional)" value={teacherNote} onChange={(event) => setTeacherNote(event.currentTarget.value)} maxLength={1000} />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setSelected(null)}>Cancel</Button>
            <Button onClick={() => void saveIntervention()} loading={savingIntervention}>Confirm and create intervention</Button>
          </Group>
        </Stack>
      </>}
    </Modal>
  return <div className="page">
    <Group justify="space-between" align="flex-start" mb="lg">
      <div>
        <Text size="sm" c="dimmed">Student performance</Text>
        <Title order={2}>Early learning-support signals</Title>
        <Text size="sm" c="dimmed">Review recurring patterns in recorded learning evidence and decide whether a student needs further assessment or support.</Text>
      </div>
      <Button leftSection={<IconRefresh size={16}/>} variant="default" onClick={() => void load()} loading={loading} disabled={!classId}>Refresh</Button>
    </Group>

    <Card withBorder mb="md">
      <Group align="end">
        <Select
          label="Class and section"
          placeholder={classLoading ? 'Loading classes…' : 'Select a class'}
          searchable
          clearable
          data={classOptions}
          value={classId}
          onChange={setClassId}
          disabled={classLoading}
          style={{ flex: 1, minWidth: 240 }}
        />
        <Select
          label="Review period"
          data={[{ value: '30', label: 'Last 30 days' }, { value: '60', label: 'Last 60 days' }, { value: '90', label: 'Last 90 days' }]}
          value={days}
          onChange={(value) => setDays(value || '60')}
          style={{ width: 170 }}
        />
      </Group>
    </Card>

    {error && <Alert color="red" title="Unable to load learning signals" mb="md">{error}</Alert>}
    {!classId && !classLoading && <Alert color="blue" title="Choose a class to begin">The review is class-based so that the results remain within your authorized teaching or academic scope.</Alert>}
    {loading && <Group justify="center" py="xl"><Loader/><Text size="sm">Reviewing recorded evidence…</Text></Group>}
    {report && !loading && <>
      <SimpleGrid cols={{ base: 2, sm: 4 }} mb="md">
        <Card withBorder><Text size="xs" c="dimmed">Students reviewed</Text><Title order={2}>{report.summary.studentsReviewed}</Title></Card>
        <Card withBorder><Text size="xs" c="dimmed">Students flagged for review</Text><Title order={2}>{report.summary.studentsFlagged}</Title></Card>
        <Card withBorder><Text size="xs" c="dimmed">Priority reviews</Text><Title order={2} c={report.summary.priorityReviews ? 'orange' : undefined}>{report.summary.priorityReviews}</Title></Card>
        <Card withBorder><Text size="xs" c="dimmed">Signals found</Text><Title order={2}>{report.summary.recurringConceptSignals + report.summary.foundationalSkillSignals + report.summary.classworkPatternSignals}</Title></Card>
      </SimpleGrid>
      <SimpleGrid cols={{ base: 1, sm: 3 }} mb="md">
        <Card withBorder><Text size="xs" c="dimmed">Recurring concept patterns</Text><Title order={3}>{report.summary.recurringConceptSignals}</Title></Card>
        <Card withBorder><Text size="xs" c="dimmed">Foundational skill signals</Text><Title order={3}>{report.summary.foundationalSkillSignals}</Title></Card>
        <Card withBorder><Text size="xs" c="dimmed">Classwork patterns</Text><Title order={3}>{report.summary.classworkPatternSignals}</Title></Card>
      </SimpleGrid>
      <Card withBorder>
        <Group justify="space-between" mb="sm">
          <Title order={4}>Students requiring teacher review</Title>
          <Badge variant="light">{report.students.length} students</Badge>
        </Group>
        {report.students.length ? <Table.ScrollContainer minWidth={850}>
          <Table striped highlightOnHover>
            <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Review level</Table.Th><Table.Th>Signals</Table.Th><Table.Th>Learning profile</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {report.students.map((item) => <Table.Tr key={item.student.id}>
                <Table.Td>
                  <Text fw={600} size="sm">{item.student.name}</Text>
                  <Text size="xs" c="dimmed">Roll: {item.student.rollNumber ?? '—'} · {item.student.admissionNumber ?? ''}</Text>
                </Table.Td>
                <Table.Td><Badge color={item.priority === 'priority_review' ? 'orange' : 'blue'}>{item.priority === 'priority_review' ? 'Priority review' : 'Review'}</Badge></Table.Td>
                <Table.Td>
                  <Stack gap="xs">
                    {item.signals.map((signal) => <Card key={signal.key} withBorder padding="sm">
                      <Group justify="space-between" mb={4}>
                        <Text fw={600} size="sm">{signal.title}</Text>
                        <Badge variant="light" color="gray">{categoryLabel(signal.category)}</Badge>
                      </Group>
                      {signal.evidence.map((line, index) => <Text key={index} size="xs" c="dimmed">{line}</Text>)}
                      <Text size="sm" mt={6}><Text span fw={600}>Suggested next step: </Text>{signal.recommendation}</Text>
                    </Card>)}
                  </Stack>
                </Table.Td>
                <Table.Td>
                  <Stack gap="xs">
                    <Button size="xs" variant="light" onClick={() => navigate('/learning-profile/' + item.student.id)}>Open profile</Button>
                    <Button size="xs" leftSection={<IconClipboardPlus size={14}/>} onClick={() => openIntervention(item.student, signal)} disabled={!signal.subjectId}>Plan support</Button>
                  </Stack>
                </Table.Td>
              </Table.Tr>)}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer> : <Text size="sm" c="dimmed">No patterns met the current review thresholds in this period. This does not guarantee that every student has no learning needs; incomplete records may limit detection.</Text>}
      </Card>
      <Alert color="yellow" mt="md" title="Teacher review is required">
        {report.guidance} These suggestions support professional observation; they do not label, rank ability or diagnose a condition.
      </Alert>
      <Text size="xs" c="dimmed" mt="xs">Generated {new Date(report.generatedAt).toLocaleString()} · {report.periodDays}-day review period.</Text>
    </>}
  </div>
  </>;
}
