import { useEffect, useState } from 'react';
import {
  Alert, Anchor, Badge, Button, Card, Container, Group, Loader, Pagination, SimpleGrid,
  Stack, Table, Text, TextInput, Title,
} from '@mantine/core';
import { IconBuilding, IconSchool, IconUsers } from '@tabler/icons-react';
import api from '../lib/api';
import { Link } from 'react-router-dom';

interface Summary {
  schools: { total: number; active: number; inactive: number };
  users: { total: number };
  credentialRequests: { pending: number };
  generatedAt: string;
}
interface SchoolRow {
  _id: string;
  name: string;
  code: string;
  contactEmail?: string;
  contactPhone?: string;
  isActive: boolean;
  userCount: number;
}
interface SchoolResponse {
  data: SchoolRow[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export function PlatformDashboardPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [schools, setSchools] = useState<SchoolResponse | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.get<Summary>('/platform/dashboard/summary'),
      api.get<SchoolResponse>('/platform/schools', { params: { search, page, limit: 10 } }),
    ]).then(([summaryResponse, schoolsResponse]) => {
      if (!active) return;
      setSummary(summaryResponse.data);
      setSchools(schoolsResponse.data);
    }).catch(() => {
      if (active) setError('Could not load platform data. Please refresh or sign in again.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [search, page]);

  return (
    <Container size="xl" py="lg">
      <Stack gap="lg">
        <div>
          <Text size="sm" c="dimmed" fw={600}>EDUTRACK · PLATFORM CONTROL</Text>
          <Title order={2}>Platform Owner Dashboard</Title>
          <Text c="dimmed" size="sm">Global school directory and platform overview.</Text>
          <Button component={Link} to="/platform/credential-requests" mt="sm" variant="light">Review credential requests ({summary?.credentialRequests.pending ?? 0} pending)</Button>
        </div>

        {error && <Alert color="red" title="Unable to load dashboard">{error}</Alert>}

        {loading && !summary ? (
          <Group justify="center" py="xl"><Loader /></Group>
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
            <Card withBorder radius="md">
              <Group justify="space-between">
                <Text c="dimmed" size="sm">Registered schools</Text>
                <IconBuilding size={20} />
              </Group>
              <Title order={2}>{summary?.schools.total ?? '—'}</Title>
            </Card>
            <Card withBorder radius="md">
              <Group justify="space-between">
                <Text c="dimmed" size="sm">Active schools</Text>
                <IconSchool size={20} />
              </Group>
              <Title order={2}>{summary?.schools.active ?? '—'}</Title>
            </Card>
            <Card withBorder radius="md">
              <Group justify="space-between">
                <Text c="dimmed" size="sm">Inactive schools</Text>
                <IconBuilding size={20} />
              </Group>
              <Title order={2}>{summary?.schools.inactive ?? '—'}</Title>
            </Card>
            <Card withBorder radius="md">
              <Group justify="space-between">
                <Text c="dimmed" size="sm">Registered users</Text>
                <IconUsers size={20} />
              </Group>
              <Title order={2}>{summary?.users.total ?? '—'}</Title>
            </Card>
          </SimpleGrid>
        )}

        <Card withBorder radius="md">
          <Group justify="space-between" mb="md">
            <div>
              <Title order={3}>Schools</Title>
              <Text c="dimmed" size="sm">All registered schools across EduTrack.</Text>
            </div>
            <TextInput
              placeholder="Search name, code, email or phone"
              value={search}
              onChange={(event) => { setSearch(event.currentTarget.value); setPage(1); }}
              w={{ base: '100%', sm: 300 }}
            />
          </Group>

          {loading && <Loader size="sm" />}
          {!loading && schools?.data.length === 0 && <Text c="dimmed" py="md">No schools found.</Text>}
          {schools && schools.data.length > 0 && (
            <>
              <Table.ScrollContainer minWidth={680}>
                <Table verticalSpacing="sm" striped highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>School</Table.Th>
                      <Table.Th>Code</Table.Th>
                      <Table.Th>Contact</Table.Th>
                      <Table.Th>Users</Table.Th>
                      <Table.Th>Status</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {schools.data.map((school) => (
                      <Table.Tr key={school._id}>
                        <Table.Td>
                          <Anchor component={Link} to={`/platform/schools/${school._id}`} fw={600}>{school.name}</Anchor>
                          <Text size="xs" c="dimmed">{school._id}</Text>
                        </Table.Td>
                        <Table.Td>{school.code}</Table.Td>
                        <Table.Td>
                          <Text size="sm">{school.contactEmail || '—'}</Text>
                          <Text size="xs" c="dimmed">{school.contactPhone || ''}</Text>
                        </Table.Td>
                        <Table.Td>{school.userCount}</Table.Td>
                        <Table.Td>
                          <Badge color={school.isActive ? 'green' : 'gray'}>
                            {school.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
              {schools.pagination.totalPages > 1 && (
                <Group justify="flex-end" mt="md">
                  <Pagination value={page} onChange={setPage} total={schools.pagination.totalPages} />
                </Group>
              )}
            </>
          )}
        </Card>
        <Text size="xs" c="dimmed">School and user totals are read directly from the database. School activation, suspension and credential decisions are restricted to platform administrators and recorded in the audit log.</Text>
      </Stack>
    </Container>
  );
}
