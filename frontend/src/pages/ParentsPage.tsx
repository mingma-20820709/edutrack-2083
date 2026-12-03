import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Group, Pagination, Table, Text, TextInput, Title } from '@mantine/core';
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

  const load = useCallback(async (page = 1) => {
    try {
      const { data } = await api.get<PaginatedResponse<ParentRecord>>('/parent-students/parents', {
        params: { page, limit: 10, search: query || undefined },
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
  }, [query]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Family records</Text><Title order={2}>Parents and guardians</Title></div>
      </div>
      <div className="table-toolbar">
        <TextInput
          leftSection={<IconSearch size={16} />}
          placeholder="Search parent name, email or phone"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') setQuery(search.trim());
          }}
          style={{ width: 340 }}
        />
        <Button variant="light" onClick={() => setQuery(search.trim())}>Search</Button>
      </div>
      <div className="table-card">
        <Table.ScrollContainer minWidth={760}>
          <Table verticalSpacing="md" highlightOnHover>
            <Table.Thead><Table.Tr><Table.Th>Parent / guardian</Table.Th><Table.Th>Contact</Table.Th><Table.Th>Linked students</Table.Th><Table.Th>Status</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {parents.map((parent) => (
                <Table.Tr key={parent._id}>
                  <Table.Td>
                    <Button component={Link} to={`/parents/${parent._id}`} variant="subtle" px={0}>
                      {parent.displayName || parent.username || 'Unnamed parent'}
                    </Button>
                    <Text size="xs" c="dimmed">{parent.username || 'No username'}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{parent.email || 'No email'}</Text>
                    <Text size="xs" c="dimmed">{parent.phoneNumber || 'No phone'}</Text>
                  </Table.Td>
                  <Table.Td><Badge variant="light">{parent.linkedStudentCount}</Badge></Table.Td>
                  <Table.Td><Badge color={parent.isActive ? 'teal' : 'gray'}>{parent.isActive ? 'Active' : 'Inactive'}</Badge></Table.Td>
                </Table.Tr>
              ))}
              {parents.length === 0 && <Table.Tr><Table.Td colSpan={4}><Text ta="center" c="dimmed" py="xl">No parent accounts found</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="space-between" p="md">
          <Text size="sm" c="dimmed">{pagination.total} parents and guardians</Text>
          <Pagination value={pagination.page} total={Math.max(1, pagination.totalPages)} onChange={(page) => void load(page)} />
        </Group>
      </div>
    </div>
  );
}
