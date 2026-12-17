import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, Group, Select, Table, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconRefresh } from '@tabler/icons-react';
import api from '../lib/api';

interface AuditActor { _id: string; displayName?: string; username?: string; role?: string }
interface AuditLogRow {
  _id: string;
  actorId: AuditActor | string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  route: string;
  method: string;
  createdAt: string;
}
interface AuditLogResponse {
  data: AuditLogRow[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse | null>(null);
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState<string | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (nextPage = page) => {
    setLoading(true);
    try {
      const { data } = await api.get<AuditLogResponse>('/audit-logs', {
        params: {
          page: nextPage, limit: 50, action: action.trim() || undefined,
          entityType: entityType || undefined, from: from || undefined, to: to || undefined,
        },
      });
      setLogs(data);
      setPage(nextPage);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Audit history unavailable', message: response.response?.data?.message || 'Could not load audit history.', color: 'red' });
    } finally { setLoading(false); }
  }, [page, action, entityType, from, to]);

  useEffect(() => { void load(1); }, []);

  const entityOptions = [
    'Assignments', 'Responses', 'Evaluations', 'Classes', 'Students', 'Users',
    'Questions', 'Topics', 'Discipline', 'BasicSkills', 'Handwriting',
    'ParentStudents', 'DailyRecords',
  ].map((value) => ({ value, label: value.replace(/([A-Z])/g, ' $1').trim() }));

  const actorName = (actor: AuditActor | string) => typeof actor === 'string' ? actor : actor.displayName || actor.username || actor._id;

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Administration</Text><Title order={2}>Audit history</Title></div>
        <Button variant="light" leftSection={<IconRefresh size={16} />} onClick={() => void load(1)}>Refresh</Button>
      </div>
      <Card className="no-print" withBorder radius="lg" mb="lg">
        <Group grow align="end">
          <TextInput label="Search action" placeholder="e.g. PATCH /classes" value={action} onChange={(event) => setAction(event.currentTarget.value)} />
          <Select label="Entity type" placeholder="All entities" clearable searchable data={entityOptions} value={entityType} onChange={setEntityType} />
          <TextInput type="date" label="From" value={from} onChange={(event) => setFrom(event.currentTarget.value)} />
          <TextInput type="date" label="To" value={to} onChange={(event) => setTo(event.currentTarget.value)} />
          <Button loading={loading} onClick={() => void load(1)}>Apply filters</Button>
        </Group>
      </Card>
      <Card withBorder radius="lg">
        <Group justify="space-between" mb="md">
          <Title order={3}>Recorded changes</Title>
          <Badge variant="light">{logs?.pagination.total ?? 0} total</Badge>
        </Group>
        <Table.ScrollContainer minWidth={760}>
          <Table striped highlightOnHover>
            <Table.Thead><Table.Tr><Table.Th>Date & time</Table.Th><Table.Th>Actor</Table.Th><Table.Th>Action</Table.Th><Table.Th>Entity</Table.Th><Table.Th>Record ID</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {logs?.data.map((item) => (
                <Table.Tr key={item._id}>
                  <Table.Td>{new Date(item.createdAt).toLocaleString()}</Table.Td>
                  <Table.Td><Text size="sm" fw={600}>{actorName(item.actorId)}</Text><Text size="xs" c="dimmed">{item.actorRole}</Text></Table.Td>
                  <Table.Td><Badge variant="light">{item.method}</Badge><Text size="xs" mt={4}>{item.action}</Text></Table.Td>
                  <Table.Td>{item.entityType}</Table.Td>
                  <Table.Td><Text size="xs" ff="monospace">{item.entityId || '—'}</Text></Table.Td>
                </Table.Tr>
              ))}
              {!logs?.data.length && !loading && <Table.Tr><Table.Td colSpan={5}><Text c="dimmed" ta="center">No audit entries match these filters.</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="space-between" mt="md">
          <Text size="xs" c="dimmed">Page {logs?.pagination.page ?? 1} of {Math.max(logs?.pagination.totalPages ?? 1, 1)}</Text>
          <Group gap="xs">
            <Button size="xs" variant="default" disabled={!logs || logs.pagination.page <= 1 || loading} onClick={() => void load(page - 1)}>Previous</Button>
            <Button size="xs" variant="default" disabled={!logs || logs.pagination.page >= logs.pagination.totalPages || loading} onClick={() => void load(page + 1)}>Next</Button>
          </Group>
        </Group>
      </Card>
      <Text size="xs" c="dimmed" mt="md">The audit trail records successful write actions. It stores the actor, route and record reference, not passwords or submitted answer content.</Text>
    </div>
  );
}
