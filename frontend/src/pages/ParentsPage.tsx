import { useCallback, useEffect, useState } from 'react';
import { Avatar, Badge, Button, Card, Group, Pagination, SegmentedControl, Select, SimpleGrid, Table, Text, TextInput, Title } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import type { PaginatedResponse, User } from '../types';

interface ParentRecord extends User {
  displayName?: string;
  phoneNumber?: string;
  linkedStudentCount: number;
}

export function ParentsPage() {
  const [parents, setParents] = useState<ParentRecord[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState('10');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  const load = useCallback(async (page = 1) => {
    try {
      const { data } = await api.get<PaginatedResponse<ParentRecord>>('/parent-students/parents', {
        params: { page, limit: Number(limit), search: query || undefined },
      });
      setParents(data.data);
      setPagination(data.pagination);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({
        title: 'Could not load parents',
        message: response.response?.data?.message || 'Unknown error',
        color: 'red',
      });
    }
  }, [limit, query]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Family records</Text><Title order={2}>Parents and guardians</Title></div>
      </div>
      <Card className="student-filter-panel" padding="lg" radius="lg" withBorder mb="lg">
        <Group justify="space-between" align="center" mb="md">
          <div>
            <Text fw={700}>Find families</Text>
            <Text size="xs" c="dimmed">Search parent or guardian records and choose a list layout.</Text>
          </div>
          <SegmentedControl
            aria-label="Parent list view"
            value={viewMode}
            onChange={(value) => setViewMode(value as 'table' | 'cards')}
            data={[{ label: 'Table', value: 'table' }, { label: 'Cards', value: 'cards' }]}
          />
        </Group>
        <div className="student-filter-grid parent-filter-grid">
          <div className="student-search-control">
            <TextInput
              label="Search"
              leftSection={<IconSearch size={16} />}
              placeholder="Name, email or phone"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') setQuery(search.trim());
              }}
            />
            <Button variant="light" onClick={() => setQuery(search.trim())}>Search</Button>
          </div>
          <Select
            label="Parents per page"
            value={limit}
            onChange={(value) => value && setLimit(value)}
            data={[
              { value: '10', label: '10 per page' },
              { value: '20', label: '20 per page' },
              { value: '50', label: '50 per page' },
              { value: '100', label: '100 per page' },
            ]}
          />
        </div>
      </Card>
      {viewMode === 'table' ? (
        <div className="table-card">
          <Table.ScrollContainer minWidth={760}>
            <Table verticalSpacing="md" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Parent / guardian</Table.Th>
                  <Table.Th>Contact</Table.Th>
                  <Table.Th>Linked students</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {parents.map((parent) => (
                  <Table.Tr key={parent._id}>
                    <Table.Td>
                      <Group gap="sm" wrap="nowrap">
                        <Avatar src={parent.profileImage} radius="xl" size="md" color="indigo">
                          {(parent.displayName || parent.username || 'P').slice(0, 2).toUpperCase()}
                        </Avatar>
                        <div>
                          <Text fw={600}>{parent.displayName || parent.username || 'Unnamed parent'}</Text>
                          <Text size="xs" c="dimmed">{parent.username || 'No username'}</Text>
                        </div>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{parent.phoneNumber || 'No phone recorded'}</Text>
                      <Text size="xs" c="dimmed">{parent.email || 'No email recorded'}</Text>
                    </Table.Td>
                    <Table.Td><Badge variant="light">{parent.linkedStudentCount}</Badge></Table.Td>
                    <Table.Td><Badge color={parent.isActive ? 'teal' : 'gray'}>{parent.isActive ? 'Active' : 'Inactive'}</Badge></Table.Td>
                    <Table.Td>
                      <Button component={Link} to={`/parents/${parent._id}`} variant="light" size="xs">Open profile</Button>
                    </Table.Td>
                  </Table.Tr>
                ))}
                {parents.length === 0 && (
                  <Table.Tr><Table.Td colSpan={5}><Text ta="center" c="dimmed" py="xl">No parent accounts found</Text></Table.Td></Table.Tr>
                )}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </div>
      ) : parents.length === 0 ? (
        <Card className="family-empty-card" padding="xl">
          <Text ta="center" c="dimmed">No parent accounts found.</Text>
        </Card>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
          {parents.map((parent) => (
            <Card key={parent._id} className="family-profile-card" padding="lg" radius="lg" withBorder>
              <div className="family-profile-cover" />
              <Group align="flex-end" gap="md" mt={-46}>
                <Avatar src={parent.profileImage} radius="xl" size={92} className="family-profile-avatar" color="indigo">
                  {(parent.displayName || parent.username || 'P').slice(0, 2).toUpperCase()}
                </Avatar>
                <div style={{ paddingBottom: 4 }}>
                  <Badge color={parent.isActive ? 'teal' : 'gray'} variant="light">
                    {parent.isActive ? 'Active family account' : 'Inactive'}
                  </Badge>
                </div>
              </Group>
              <Title order={4} mt="md">
                {parent.displayName || parent.username || 'Unnamed parent'}
              </Title>
              <Text size="sm" c="dimmed">Family account · {parent.username || 'No username'}</Text>

              <div className="family-card-info">
                <Text size="xs" c="dimmed">PHONE</Text>
                <Text size="sm" fw={600}>{parent.phoneNumber || 'Not recorded'}</Text>
                <Text size="xs" c="dimmed" mt="sm">EMAIL</Text>
                <Text size="sm" fw={600} lineClamp={1}>{parent.email || 'Not recorded'}</Text>
              </div>

              <Group justify="space-between" mt="lg" align="center">
                <Badge size="lg" variant="light" color="violet">
                  {parent.linkedStudentCount} linked {parent.linkedStudentCount === 1 ? 'student' : 'students'}
                </Badge>
                <Button component={Link} to={`/parents/${parent._id}`} variant="gradient" gradient={{ from: 'indigo', to: 'violet' }} size="sm">
                  Open profile
                </Button>
              </Group>
            </Card>
          ))}
        </SimpleGrid>
      )}
      <Group justify="space-between" p="md">
        <Text size="sm" c="dimmed">{pagination.total} parents and guardians · {limit} per page</Text>
        <Pagination value={pagination.page} total={Math.max(1, pagination.totalPages)} onChange={(page) => void load(page)} />
      </Group>
    </div>
  );
}
