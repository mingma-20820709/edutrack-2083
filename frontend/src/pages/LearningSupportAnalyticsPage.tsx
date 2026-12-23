import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Group, Loader, Progress, Select, SimpleGrid,
  Stack, Table, Text, Title,
} from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import api from '../lib/api';
import type { PaginatedResponse, SchoolClass } from '../types';

interface GroupMetric {
  key: string;
  label: string;
  plans: number;
  active: number;
  closed: number;
  overdue: number;
  averageChange: number | null;
}
interface SupportPlanRow {
  id: string;
  student: { id: string; name: string; rollNumber?: string; admissionNumber?: string } | null;
  class: { id: string; className: string; section: string; academicYear: string } | null;
  subject: { id: string; name?: string; code?: string } | null;
  learningArea: string;
  planStatus: 'identified' | 'active' | 'under_review' | 'closed';
  identifiedAt: string;
  baseline: { percentage: number; assessedAt: string } | null;
  latestReassessment: { percentage: number; assessedAt: string } | null;
  change: number | null;
  goals: { total: number; achieved: number; overdue: number };
  practiceCount: number;
  reassessmentCount: number;
  followUpAt?: string;
  followUpCompletedAt?: string;
  overdueFollowUp: boolean;
  overdueGoals: Array<{ description: string; dueAt: string }>;
  lastDecision: { action: string; note: string; decidedAt: string } | null;
}
interface SupportAnalytics {
  summary: {
    plans: number; identified: number; active: number; underReview: number; closed: number;
    overdueFollowUps: number; overdueGoals: number; goals: number; achievedGoals: number;
    reassessments: number; averageBaseline: number | null;
    averageLatestReassessment: number | null; averageChange: number | null;
  };
  classes: GroupMetric[];
  subjects: GroupMetric[];
  plans: SupportPlanRow[];
}
const pct = (value: number | null) => value === null ? '—' : value.toFixed(1) + '%';
const changeLabel = (value: number | null) => value === null ? 'No reassessment' : (value > 0 ? '+' : '') + value.toFixed(1) + ' pp';

export function LearningSupportAnalyticsPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [classId, setClassId] = useState<string | null>(null);
  const [report, setReport] = useState<SupportAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<PaginatedResponse<SchoolClass>>('/classes', { params: { page: 1, limit: 100, isActive: true } })
      .then(({ data }) => setClasses(data.data))
      .catch(() => setError('Could not load class list.'));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<SupportAnalytics>('/reports/learning-support', {
        params: { classId: classId || undefined },
      });
      setReport(data);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      setError(response.response?.data?.message || 'Learning-support analytics could not be loaded.');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => { void load(); }, [load]);

  const summary = report?.summary;
  const goalRate = summary && summary.goals ? (summary.achievedGoals / summary.goals) * 100 : 0;
  const classOptions = classes.map((item) => ({ value: item._id, label: item.className + ' · ' + item.section + ' · ' + item.academicYear }));

  return <div className="page">
    <Group justify="space-between" align="flex-start" mb="lg">
      <div>
        <Text size="sm" c="dimmed">Student performance</Text>
        <Title order={2}>Learning support analytics</Title>
        <Text size="sm" c="dimmed">Monitor interventions, measurable goals, reassessment progress and overdue reviews across accessible classes.</Text>
      </div>
      <Button leftSection={<IconRefresh size={16}/>} variant="default" onClick={() => void load()} loading={loading}>Refresh</Button>
    </Group>

    <Card withBorder mb="md">
      <Group align="end">
        <Select
          label="Class and section"
          placeholder="All accessible classes"
          clearable
          searchable
          data={classOptions}
          value={classId}
          onChange={setClassId}
          style={{ flex: 1, minWidth: 240 }}
        />
        <Text size="xs" c="dimmed">Leave blank to review all classes you are authorized to access.</Text>
      </Group>
    </Card>

    {error && <Alert color="red" title="Unable to load analytics" mb="md">{error}</Alert>}
    {loading && !report ? <Group justify="center" py="xl"><Loader/><Text size="sm">Loading learning-support data…</Text></Group> : null}
    {report && summary && <>
      <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }} mb="md">
        <Card withBorder><Text size="xs" c="dimmed">Total support plans</Text><Title order={2}>{summary.plans}</Title><Text size="xs" c="dimmed">{summary.identified} identified · {summary.active} active</Text></Card>
        <Card withBorder><Text size="xs" c="dimmed">Under review</Text><Title order={2}>{summary.underReview}</Title><Text size="xs" c="dimmed">{summary.closed} closed plans</Text></Card>
        <Card withBorder><Text size="xs" c="dimmed">Overdue follow-ups</Text><Title order={2} c={summary.overdueFollowUps ? 'red' : 'green'}>{summary.overdueFollowUps}</Title><Text size="xs" c="dimmed">Scheduled reviews not completed</Text></Card>
        <Card withBorder><Text size="xs" c="dimmed">Overdue learning goals</Text><Title order={2} c={summary.overdueGoals ? 'orange' : 'green'}>{summary.overdueGoals}</Title><Text size="xs" c="dimmed">Active goals past target date</Text></Card>
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, sm: 3 }} mb="md">
        <Card withBorder><Text size="xs" c="dimmed">Average baseline</Text><Title order={2}>{pct(summary.averageBaseline)}</Title></Card>
        <Card withBorder><Text size="xs" c="dimmed">Average latest reassessment</Text><Title order={2}>{pct(summary.averageLatestReassessment)}</Title><Text size="xs" c="dimmed">{summary.reassessments} formal reassessments recorded</Text></Card>
        <Card withBorder><Text size="xs" c="dimmed">Average change</Text><Title order={2} c={summary.averageChange === null ? undefined : summary.averageChange >= 0 ? 'green' : 'red'}>{changeLabel(summary.averageChange)}</Title><Text size="xs" c="dimmed">Latest reassessment compared with baseline</Text></Card>
      </SimpleGrid>

      <Card withBorder mb="md">
        <Group justify="space-between" mb="xs">
          <Text fw={600}>Measurable goal achievement</Text>
          <Text size="sm" fw={600}>{summary.achievedGoals} / {summary.goals}</Text>
        </Group>
        <Progress value={goalRate} size="lg" radius="xl"/>
        <Text size="xs" c="dimmed" mt={5}>Only goals explicitly marked achieved by a formal reassessment count as achieved.</Text>
      </Card>

      <SimpleGrid cols={{ base: 1, lg: 2 }} mb="md">
        <Card withBorder>
          <Title order={4} mb="sm">Class comparison</Title>
          {report.classes.length ? <Table.ScrollContainer minWidth={460}><Table striped>
            <Table.Thead><Table.Tr><Table.Th>Class</Table.Th><Table.Th>Plans</Table.Th><Table.Th>Active</Table.Th><Table.Th>Overdue</Table.Th><Table.Th>Avg. change</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>{report.classes.map(row=><Table.Tr key={row.key}>
              <Table.Td>{row.label}</Table.Td><Table.Td>{row.plans}</Table.Td><Table.Td>{row.active}</Table.Td><Table.Td><Text c={row.overdue?'red':undefined}>{row.overdue}</Text></Table.Td><Table.Td>{changeLabel(row.averageChange)}</Table.Td>
            </Table.Tr>)}</Table.Tbody>
          </Table></Table.ScrollContainer> : <Text size="sm" c="dimmed">No support plans found for the selected scope.</Text>}
        </Card>
        <Card withBorder>
          <Title order={4} mb="sm">Subject comparison</Title>
          {report.subjects.length ? <Table.ScrollContainer minWidth={460}><Table striped>
            <Table.Thead><Table.Tr><Table.Th>Subject</Table.Th><Table.Th>Plans</Table.Th><Table.Th>Active</Table.Th><Table.Th>Overdue</Table.Th><Table.Th>Avg. change</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>{report.subjects.map(row=><Table.Tr key={row.key}>
              <Table.Td>{row.label}</Table.Td><Table.Td>{row.plans}</Table.Td><Table.Td>{row.active}</Table.Td><Table.Td><Text c={row.overdue?'red':undefined}>{row.overdue}</Text></Table.Td><Table.Td>{changeLabel(row.averageChange)}</Table.Td>
            </Table.Tr>)}</Table.Tbody>
          </Table></Table.ScrollContainer> : <Text size="sm" c="dimmed">No subject data available.</Text>}
        </Card>
      </SimpleGrid>

      <Card withBorder>
        <Group justify="space-between" mb="sm">
          <Title order={4}>Individual intervention register</Title>
          <Badge variant="light">{report.plans.length} plans</Badge>
        </Group>
        {report.plans.length ? <Table.ScrollContainer minWidth={1050}><Table striped highlightOnHover>
          <Table.Thead><Table.Tr>
            <Table.Th>Student</Table.Th><Table.Th>Class</Table.Th><Table.Th>Subject / learning area</Table.Th>
            <Table.Th>Plan status</Table.Th><Table.Th>Baseline</Table.Th><Table.Th>Latest reassessment</Table.Th>
            <Table.Th>Change</Table.Th><Table.Th>Goals</Table.Th><Table.Th>Review</Table.Th><Table.Th>Profile</Table.Th>
          </Table.Tr></Table.Thead>
          <Table.Tbody>{report.plans.map(item=><Table.Tr key={item.id}>
            <Table.Td><Text fw={600} size="sm">{item.student?.name || 'Student'}</Text><Text size="xs" c="dimmed">Roll: {item.student?.rollNumber ?? '—'}</Text></Table.Td>
            <Table.Td>{item.class ? item.class.className+' · '+item.class.section : '—'}</Table.Td>
            <Table.Td><Text size="sm">{item.subject?.name || item.subject?.code || '—'}</Text><Text size="xs" c="dimmed">{item.learningArea}</Text></Table.Td>
            <Table.Td><Badge color={item.planStatus==='closed'?'green':item.planStatus==='under_review'?'orange':item.planStatus==='active'?'blue':'gray'}>{item.planStatus.replaceAll('_',' ')}</Badge></Table.Td>
            <Table.Td>{pct(item.baseline?.percentage ?? null)}</Table.Td>
            <Table.Td>{pct(item.latestReassessment?.percentage ?? null)}</Table.Td>
            <Table.Td><Text c={item.change===null?undefined:item.change>=0?'green':'red'}>{changeLabel(item.change)}</Text></Table.Td>
            <Table.Td>{item.goals.achieved}/{item.goals.total} achieved{item.goals.overdue>0?<Text size="xs" c="red">{item.goals.overdue} overdue</Text>:null}</Table.Td>
            <Table.Td>{item.overdueFollowUp?<Badge color="red">Overdue</Badge>:item.followUpCompletedAt?<Badge color="green">Completed</Badge>:item.followUpAt?<Badge color="blue">Scheduled</Badge>:<Text size="xs" c="dimmed">Not scheduled</Text>}</Table.Td>
            <Table.Td><Button size="xs" variant="light" disabled={!item.student?.id} onClick={()=>item.student?.id && navigate('/learning-profile/'+item.student.id)}>Open</Button></Table.Td>
          </Table.Tr>)}</Table.Tbody>
        </Table></Table.ScrollContainer> : <Text size="sm" c="dimmed">No individual support plans match these filters.</Text>}
      </Card>
      <Text size="xs" c="dimmed" mt="sm">Progress averages use plans with recorded baseline or reassessment data. A positive change is a score difference in percentage points; it does not by itself prove that a learning difficulty is resolved.</Text>
    </>}
  </div>;
}
