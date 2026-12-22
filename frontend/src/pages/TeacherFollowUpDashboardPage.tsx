import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Card, Group, Loader, SimpleGrid, Stack, Table, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';

type FollowUp = {
  _id: string;
  studentId: { _id: string; firstName: string; middleName?: string; lastName: string; admissionNumber?: string };
  classId?: { className?: string; section?: string };
  subjectId?: { name?: string; code?: string };
  displayTag: string;
  tag: string;
  status: 'active' | 'improving' | 'resolved';
  occurrenceCount: number;
  followUpAt: string;
  followUpNote?: string;
  followUpCompletedAt?: string;
};

const dayStart = (value: string | Date) => {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
};
const studentName = (student: FollowUp['studentId']) =>
  [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ');

export function TeacherFollowUpDashboardPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<FollowUp[]>('/weaknesses/follow-ups');
      setItems(response.data);
    } catch {
      setError('Could not load scheduled learning-support reviews. Check your staff permissions and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const today = dayStart(new Date());
  const classified = useMemo(() => items.map((item) => {
    const date = dayStart(item.followUpAt);
    const bucket: 'completed' | 'overdue' | 'today' | 'upcoming' = item.followUpCompletedAt ? 'completed' : date < today ? 'overdue' : date === today ? 'today' : 'upcoming';
    return { ...item, bucket };
  }), [items, today]);

  const counts = {
    overdue: classified.filter((item) => item.bucket === 'overdue').length,
    today: classified.filter((item) => item.bucket === 'today').length,
    upcoming: classified.filter((item) => item.bucket === 'upcoming').length,
    completed: classified.filter((item) => item.bucket === 'completed').length,
  };

  const complete = async (id: string) => {
    try {
      await api.patch('/weaknesses/' + id + '/follow-up/complete');
      setItems(current => current.map(item => item._id === id ? { ...item, followUpCompletedAt: new Date().toISOString() } : item));
      notifications.show({ title: 'Follow-up completed', message: 'The review has been recorded.', color: 'green' });
    } catch {
      notifications.show({ title: 'Could not complete review', message: 'Check your permissions and try again.', color: 'red' });
    }
  };

  const visible = [...classified].sort((a, b) => {
    const order = { overdue: 0, today: 1, upcoming: 2, completed: 3 };
    return order[a.bucket] - order[b.bucket] || dayStart(a.followUpAt) - dayStart(b.followUpAt);
  });

  return <div className="page">
    <Group justify="space-between" mb="lg">
      <div>
        <Text size="sm" c="dimmed">Student performance</Text>
        <Title order={2}>Teacher follow-up dashboard</Title>
        <Text size="sm" c="dimmed">Review scheduled learning-support assessments and record completed follow-ups.</Text>
      </div>
      <Button variant="default" onClick={() => void load()}>Refresh</Button>
    </Group>

    {error && <Alert color="red" title="Unable to load follow-ups" mb="md">{error}</Alert>}
    <SimpleGrid cols={{ base: 2, sm: 4 }} mb="lg">
      <Card withBorder><Text size="xs" c="dimmed">Overdue</Text><Title order={2} c="red">{counts.overdue}</Title></Card>
      <Card withBorder><Text size="xs" c="dimmed">Due today</Text><Title order={2}>{counts.today}</Title></Card>
      <Card withBorder><Text size="xs" c="dimmed">Upcoming</Text><Title order={2}>{counts.upcoming}</Title></Card>
      <Card withBorder><Text size="xs" c="dimmed">Completed</Text><Title order={2} c="green">{counts.completed}</Title></Card>
    </SimpleGrid>

    {loading ? <Group justify="center" py="xl"><Loader /><Text size="sm">Loading follow-up schedule…</Text></Group> :
      visible.length ? <Card withBorder>
        <Table.ScrollContainer minWidth={850}>
          <Table striped highlightOnHover>
            <Table.Thead><Table.Tr>
              <Table.Th>Review date</Table.Th><Table.Th>Student</Table.Th><Table.Th>Class</Table.Th>
              <Table.Th>Subject</Table.Th><Table.Th>Learning area</Table.Th><Table.Th>Status</Table.Th><Table.Th>Action</Table.Th>
            </Table.Tr></Table.Thead>
            <Table.Tbody>{visible.map(item => <Table.Tr key={item._id}>
              <Table.Td>{new Date(item.followUpAt).toLocaleDateString()}</Table.Td>
              <Table.Td><Text fw={600} size="sm">{studentName(item.studentId)}</Text><Text size="xs" c="dimmed">{item.studentId.admissionNumber || ''}</Text></Table.Td>
              <Table.Td>{item.classId?.className || '—'} {item.classId?.section || ''}</Table.Td>
              <Table.Td>{item.subjectId?.name || item.subjectId?.code || '—'}</Table.Td>
              <Table.Td><Text size="sm">{item.displayTag || item.tag}</Text>{item.followUpNote && <Text size="xs" c="dimmed">{item.followUpNote}</Text>}</Table.Td>
              <Table.Td><Badge color={item.bucket==='overdue'?'red':item.bucket==='today'?'orange':item.bucket==='completed'?'green':'blue'}>{item.bucket==='today'?'Due today':item.bucket}</Badge></Table.Td>
              <Table.Td><Group gap="xs" wrap="nowrap">
                <Button size="xs" variant="light" onClick={() => navigate('/learning-profile/' + item.studentId._id)}>Open profile</Button>
                {!item.followUpCompletedAt && <Button size="xs" onClick={() => void complete(item._id)}>Complete</Button>}
              </Group></Table.Td>
            </Table.Tr>)}</Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card> : <Card withBorder><Stack align="center" py="xl"><Title order={4}>No scheduled follow-ups</Title><Text size="sm" c="dimmed">When a teacher schedules a review from a student's learning profile, it will appear here.</Text></Stack></Card>}
    <Text size="xs" c="dimmed" mt="sm">Completed means the teacher recorded that the review took place. It does not automatically resolve the learning difficulty.</Text>
  </div>;
}
