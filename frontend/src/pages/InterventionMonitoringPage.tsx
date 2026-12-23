import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Group, Loader, Progress, Select, SimpleGrid,
  Table, Text, Title,
} from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import api from '../lib/api';
import type { PaginatedResponse, SchoolClass } from '../types';

interface MonitoringIntervention {
  id: string;
  supportPlanId: string;
  student: { id: string; name: string; rollNumber?: string } | null;
  class: { id: string; className: string; section: string; academicYear: string } | null;
  subject: { id: string; name?: string; code?: string } | null;
  learningArea: string;
  planStatus: string;
  focus: string;
  strategy: string;
  status: string;
  startedAt: string;
  reviewAt: string;
  completedAt: string | null;
  overdue: boolean;
  outcomeNote: string | null;
  reassessmentCount: number;
  change: number | null;
}
interface DecisionPlan {
  id: string;
  student: { id: string; name: string; rollNumber?: string } | null;
  class: { id: string; className: string; section: string } | null;
  subject: { id: string; name?: string; code?: string } | null;
  learningArea: string;
  planStatus: string;
  lastDecision: { action: string; note: string; decidedAt: string } | null;
}
interface MonitoringData {
  summary: {
    supportPlans: number;
    activeInterventions: number;
    overdueReviews: number;
    reassessments: number;
    plansAwaitingDecision: number;
    averageImprovement: number | null;
  };
  interventions: MonitoringIntervention[];
  overdueReviews: MonitoringIntervention[];
  awaitingDecision: DecisionPlan[];
  reassessmentTrend: Array<{
    supportPlanId: string;
    studentName: string;
    className: string;
    baseline: number;
    latest: number;
    change: number;
    reassessmentCount: number;
    assessedAt: string;
  }>;
  effectiveness: {
    improving: number;
    unchanged: number;
    declining: number;
    awaitingReassessment: number;
  };
  attentionQueue: Array<{
    id: string;
    student: { id: string; name: string } | null;
    class: { id: string; className: string; section: string } | null;
    subject: { id: string; name?: string; code?: string } | null;
    learningArea: string;
    planStatus: string;
    reasons: string[];
    followUpAt: string | null;
    overdueGoals: Array<{ description: string; dueAt: string }>;
    baseline: { percentage: number } | null;
    latestReassessment: { percentage: number } | null;
    change: number | null;
  }>;
}
const percent = (value: number | null) => value === null ? '—' : value.toFixed(1) + '%';
const points = (value: number | null) => value === null ? 'No reassessment' : (value > 0 ? '+' : '') + value.toFixed(1) + ' pp';
const date = (value?: string | null) => value ? new Date(value).toLocaleDateString() : '—';

export function InterventionMonitoringPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [classId, setClassId] = useState<string | null>(null);
  const [data, setData] = useState<MonitoringData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<PaginatedResponse<SchoolClass>>('/classes', { params: { page: 1, limit: 100, isActive: true } })
      .then(({ data: result }) => setClasses(result.data))
      .catch(() => setError('Could not load the class list.'));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<MonitoringData>('/reports/intervention-monitoring', {
        params: { classId: classId || undefined },
      });
      setData(response.data);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || 'Intervention monitoring could not be loaded.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => { void load(); }, [load]);
  const classOptions = classes.map((item) => ({
    value: item._id,
    label: item.className + ' · ' + item.section + ' · ' + item.academicYear,
  }));
  const summary = data?.summary;

  return <div className="page">
    <Group justify="space-between" align="flex-start" mb="lg">
      <div>
        <Text size="sm" c="dimmed">Academic oversight</Text>
        <Title order={2}>School-wide intervention monitoring</Title>
        <Text size="sm" c="dimmed">Monitor active interventions, overdue reviews, reassessment progress and plans awaiting teacher decisions.</Text>
      </div>
      <Button leftSection={<IconRefresh size={16} />} variant="default" onClick={() => void load()} loading={loading}>Refresh</Button>
    </Group>

    <Card withBorder mb="md">
      <Select
        label="Class and section"
        placeholder="All accessible school classes"
        clearable searchable data={classOptions}
        value={classId} onChange={setClassId}
      />
      <Text size="xs" c="dimmed" mt="xs">Leave blank to monitor the whole school. Access is restricted to academic coordinators and administrators.</Text>
    </Card>

    {error && <Alert color="red" title="Unable to load monitoring data" mb="md">{error}</Alert>}
    {loading && !data && <Group justify="center" py="xl"><Loader /><Text size="sm">Loading intervention data…</Text></Group>}
    {data && summary && <>
      <SimpleGrid cols={{ base: 2, sm: 3, lg: 3 }} mb="md">
        <Card withBorder>
          <Text size="xs" c="dimmed">Support plans</Text>
          <Title order={2}>{summary.supportPlans}</Title>
          <Text size="xs" c="dimmed">Across selected classes</Text>
        </Card>
        <Card withBorder>
          <Text size="xs" c="dimmed">Active interventions</Text>
          <Title order={2}>{summary.activeInterventions}</Title>
          <Text size="xs" c="dimmed">Planned or currently active</Text>
        </Card>
        <Card withBorder>
          <Text size="xs" c="dimmed">Overdue reviews</Text>
          <Title order={2} c={summary.overdueReviews ? 'red' : 'green'}>{summary.overdueReviews}</Title>
          <Text size="xs" c="dimmed">Intervention review dates passed</Text>
        </Card>
        <Card withBorder>
          <Text size="xs" c="dimmed">Formal reassessments</Text>
          <Title order={2}>{summary.reassessments}</Title>
          <Text size="xs" c="dimmed">Recorded across support plans</Text>
        </Card>
        <Card withBorder>
          <Text size="xs" c="dimmed">Awaiting teacher decision</Text>
          <Title order={2} c={summary.plansAwaitingDecision ? 'orange' : undefined}>{summary.plansAwaitingDecision}</Title>
          <Text size="xs" c="dimmed">Plans marked under review</Text>
        </Card>
        <Card withBorder>
          <Text size="xs" c="dimmed">Average improvement</Text>
          <Title order={2} c={summary.averageImprovement === null ? undefined : summary.averageImprovement >= 0 ? 'green' : 'red'}>{points(summary.averageImprovement)}</Title>
          <Text size="xs" c="dimmed">Latest formal reassessment vs baseline</Text>
        </Card>
      </SimpleGrid>

      <Card withBorder mb="md">
        <Title order={4} mb="sm">Intervention effectiveness</Title>
        <Text size="xs" c="dimmed" mb="sm">Classification uses formal reassessment compared with the recorded baseline. Plans without a completed reassessment are kept separate rather than assumed ineffective.</Text>
        <SimpleGrid cols={{ base: 2, sm: 4 }}>
          <Card withBorder>
            <Text size="xs" c="dimmed">Improving</Text>
            <Title order={2} c="green">{data.effectiveness.improving}</Title>
          </Card>
          <Card withBorder>
            <Text size="xs" c="dimmed">No measured change</Text>
            <Title order={2}>{data.effectiveness.unchanged}</Title>
          </Card>
          <Card withBorder>
            <Text size="xs" c="dimmed">Below baseline</Text>
            <Title order={2} c={data.effectiveness.declining ? 'red' : undefined}>{data.effectiveness.declining}</Title>
          </Card>
          <Card withBorder>
            <Text size="xs" c="dimmed">Awaiting reassessment</Text>
            <Title order={2}>{data.effectiveness.awaitingReassessment}</Title>
          </Card>
        </SimpleGrid>
      </Card>

      <Card withBorder mb="md">
        <Group justify="space-between" mb="sm">
          <Title order={4}>Plans needing attention</Title>
          <Badge color={data.attentionQueue.length ? 'orange' : 'green'}>{data.attentionQueue.length}</Badge>
        </Group>
        <Text size="xs" c="dimmed" mb="sm">Includes overdue follow-ups, overdue measurable goals, and plans whose latest reassessment is unchanged or below baseline. These are review prompts, not automatic decisions.</Text>
        {data.attentionQueue.length ? <Table.ScrollContainer minWidth={850}><Table striped highlightOnHover>
          <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Class</Table.Th><Table.Th>Learning area</Table.Th><Table.Th>Progress</Table.Th><Table.Th>Reasons for review</Table.Th><Table.Th>Action</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>{data.attentionQueue.map(plan => <Table.Tr key={plan.id}>
            <Table.Td>{plan.student?.name || 'Student'}</Table.Td>
            <Table.Td>{plan.class ? plan.class.className + ' · ' + plan.class.section : '—'}</Table.Td>
            <Table.Td>{plan.subject?.name || plan.subject?.code || '—'}<Text size="xs" c="dimmed">{plan.learningArea}</Text></Table.Td>
            <Table.Td>{points(plan.change)}</Table.Td>
            <Table.Td>{plan.reasons.map(reason => <Badge key={reason} color="orange" variant="light" mr={4} mb={4}>{reason}</Badge>)}</Table.Td>
            <Table.Td><Button size="xs" variant="light" disabled={!plan.student?.id} onClick={() => plan.student?.id && navigate('/learning-profile/' + plan.student.id)}>Review plan</Button></Table.Td>
          </Table.Tr>)}</Table.Tbody>
        </Table></Table.ScrollContainer> : <Text size="sm" c="dimmed">No plans currently meet the attention criteria.</Text>}
      </Card>

      <Card withBorder mb="md">
        <Group justify="space-between" mb="sm">
          <Title order={4}>Overdue intervention reviews</Title>
          <Badge color={data.overdueReviews.length ? 'red' : 'green'}>{data.overdueReviews.length}</Badge>
        </Group>
        {data.overdueReviews.length ? <Table.ScrollContainer minWidth={850}><Table striped highlightOnHover>
          <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Class</Table.Th><Table.Th>Subject</Table.Th><Table.Th>Intervention focus</Table.Th><Table.Th>Review date</Table.Th><Table.Th>Action</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>{data.overdueReviews.map(item => <Table.Tr key={item.supportPlanId + item.id}>
            <Table.Td>{item.student?.name || 'Student'}</Table.Td>
            <Table.Td>{item.class ? item.class.className + ' · ' + item.class.section : '—'}</Table.Td>
            <Table.Td>{item.subject?.name || item.subject?.code || '—'}</Table.Td>
            <Table.Td>{item.focus}</Table.Td>
            <Table.Td><Text c="red" fw={600}>{date(item.reviewAt)}</Text></Table.Td>
            <Table.Td><Button size="xs" variant="light" disabled={!item.student?.id} onClick={() => item.student?.id && navigate('/learning-profile/' + item.student.id)}>Open plan</Button></Table.Td>
          </Table.Tr>)}</Table.Tbody>
        </Table></Table.ScrollContainer> : <Text size="sm" c="dimmed">No overdue intervention reviews in this scope.</Text>}
      </Card>

      <Card withBorder mb="md">
        <Group justify="space-between" mb="sm">
          <Title order={4}>Plans awaiting teacher decision</Title>
          <Badge color={data.awaitingDecision.length ? 'orange' : 'green'}>{data.awaitingDecision.length}</Badge>
        </Group>
        {data.awaitingDecision.length ? <Table.ScrollContainer minWidth={760}><Table striped>
          <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Class</Table.Th><Table.Th>Subject / learning area</Table.Th><Table.Th>Last decision</Table.Th><Table.Th>Action</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>{data.awaitingDecision.map(plan => <Table.Tr key={plan.id}>
            <Table.Td>{plan.student?.name || 'Student'}</Table.Td>
            <Table.Td>{plan.class ? plan.class.className + ' · ' + plan.class.section : '—'}</Table.Td>
            <Table.Td>{plan.subject?.name || plan.subject?.code || '—'}<Text size="xs" c="dimmed">{plan.learningArea}</Text></Table.Td>
            <Table.Td>{plan.lastDecision ? plan.lastDecision.action + ' · ' + date(plan.lastDecision.decidedAt) : 'No decision recorded'}</Table.Td>
            <Table.Td><Button size="xs" variant="light" disabled={!plan.student?.id} onClick={() => plan.student?.id && navigate('/learning-profile/' + plan.student.id)}>Review plan</Button></Table.Td>
          </Table.Tr>)}</Table.Tbody>
        </Table></Table.ScrollContainer> : <Text size="sm" c="dimmed">No plans are currently marked under review.</Text>}
      </Card>

      <Card withBorder mb="md">
        <Title order={4} mb="sm">Reassessment improvement trends</Title>
        {data.reassessmentTrend.length ? <Table.ScrollContainer minWidth={760}><Table striped>
          <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Class</Table.Th><Table.Th>Baseline</Table.Th><Table.Th>Latest reassessment</Table.Th><Table.Th>Change</Table.Th><Table.Th>Reassessments</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>{data.reassessmentTrend.map(item => <Table.Tr key={item.supportPlanId}>
            <Table.Td>{item.studentName}</Table.Td><Table.Td>{item.className}</Table.Td><Table.Td>{percent(item.baseline)}</Table.Td><Table.Td>{percent(item.latest)}</Table.Td>
            <Table.Td><Text c={item.change >= 0 ? 'green' : 'red'} fw={600}>{points(item.change)}</Text></Table.Td>
            <Table.Td>{item.reassessmentCount}</Table.Td>
          </Table.Tr>)}</Table.Tbody>
        </Table></Table.ScrollContainer> : <Text size="sm" c="dimmed">Formal reassessments will appear here when baseline and reassessment records are available.</Text>}
        {data.reassessmentTrend.length ? <Progress mt="md" value={Math.max(0, Math.min(100, data.reassessmentTrend.filter(item => item.change >= 0).length / data.reassessmentTrend.length * 100))} /> : null}
        <Text size="xs" c="dimmed" mt="xs">Improvement is measured as percentage-point change from the recorded baseline. It is a monitoring indicator, not proof that a learning need is resolved.</Text>
      </Card>

      <Card withBorder>
        <Group justify="space-between" mb="sm">
          <Title order={4}>Intervention register</Title>
          <Badge variant="light">{data.interventions.length} interventions</Badge>
        </Group>
        {data.interventions.length ? <Table.ScrollContainer minWidth={950}><Table striped highlightOnHover>
          <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Class</Table.Th><Table.Th>Learning focus</Table.Th><Table.Th>Strategy</Table.Th><Table.Th>Status</Table.Th><Table.Th>Review date</Table.Th><Table.Th>Progress</Table.Th><Table.Th>Profile</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>{data.interventions.map(item => <Table.Tr key={item.supportPlanId + item.id}>
            <Table.Td>{item.student?.name || 'Student'}</Table.Td>
            <Table.Td>{item.class ? item.class.className + ' · ' + item.class.section : '—'}</Table.Td>
            <Table.Td>{item.focus}<Text size="xs" c="dimmed">{item.learningArea}</Text></Table.Td>
            <Table.Td>{item.strategy.replaceAll('_', ' ')}</Table.Td>
            <Table.Td><Badge color={item.status === 'completed' ? 'green' : item.status === 'changed' ? 'gray' : item.overdue ? 'red' : 'blue'}>{item.status}</Badge></Table.Td>
            <Table.Td>{date(item.reviewAt)}</Table.Td>
            <Table.Td>{points(item.change)}</Table.Td>
            <Table.Td><Button size="xs" variant="light" disabled={!item.student?.id} onClick={() => item.student?.id && navigate('/learning-profile/' + item.student.id)}>Open</Button></Table.Td>
          </Table.Tr>)}</Table.Tbody>
        </Table></Table.ScrollContainer> : <Text size="sm" c="dimmed">No intervention activities have been recorded yet.</Text>}
      </Card>
    </>}
  </div>;
}
