import { useCallback, useEffect, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Modal,
  Pagination,
  Select,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconEdit, IconPlus, IconSearch } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import type { PaginatedResponse, User, UserRole } from '../types';

const roleOptions: Array<{ value: UserRole; label: string }> = [
  { value: 'admin', label: 'Admin' },
  { value: 'academic_coordinator', label: 'Academic coordinator' },
  { value: 'eca_coordinator', label: 'ECA coordinator' },
  { value: 'academic_head', label: 'Academic head' },
  { value: 'principal', label: 'Principal' },
  { value: 'exam_coordinator', label: 'Exam coordinator' },
  { value: 'quiz_club_coach', label: 'Quiz club coach' },
  { value: 'quiz_coordinator', label: 'Quiz coordinator' },
  { value: 'quiz_organizer', label: 'Quiz organizer' },
  { value: 'house_coordinator', label: 'House coordinator' },
  { value: 'dance_coach', label: 'Dance coach' },
  { value: 'sports_coach', label: 'Sports coach' },
  { value: 'level_coordinator', label: 'Level coordinator' },
  { value: 'manager', label: 'Manager' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'student', label: 'Student' },
  { value: 'parent', label: 'Parent' },
];

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [form, setForm] = useState({
    email: '',
    username: '',
    password: '',
    displayName: '',
    phoneNumber: '',
    role: 'teacher',
    attendanceLevel: '',
  });
  const [editForm, setEditForm] = useState({
    email: '',
    username: '',
    displayName: '',
    phoneNumber: '',
    role: 'teacher',
    attendanceLevel: '',
  });

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get<PaginatedResponse<User>>('/users', {
        params: { page, limit: 10, search: query || undefined, role: role || undefined },
      });
      setUsers(data.data);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  }, [query, role]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const createUser = async () => {
    setCreating(true);
    try {
      await api.post('/users', {
        email: form.email,
        username: form.username || undefined,
        password: form.password,
        displayName: form.displayName || undefined,
        phoneNumber: form.phoneNumber || undefined,
        role: form.role as UserRole,
        attendanceLevel: form.attendanceLevel || undefined,
      });
      notifications.show({ title: 'User created', message: 'The account is ready.', color: 'green' });
      setCreateOpen(false);
      setForm({ email: '', username: '', password: '', displayName: '', phoneNumber: '', role: 'teacher', attendanceLevel: '' });
      await load(1);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not create user', message: response.response?.data?.message || 'Unknown error', color: 'red' });
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (user: User) => {
    try {
      await api.patch(`/users/${user._id}/${user.isActive ? 'deactivate' : 'activate'}`);
      notifications.show({ title: 'Account updated', message: `${user.username || user.email} was ${user.isActive ? 'deactivated' : 'activated'}.`, color: 'green' });
      await load(pagination.page);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not update account', message: response.response?.data?.message || 'Unknown error', color: 'red' });
    }
  };

  const openEdit = (user: User) => {
    setSelectedUser(user);
    setEditForm({
      email: user.email || '',
      username: user.username || '',
      displayName: user.displayName || '',
      phoneNumber: user.phoneNumber || '',
      role: user.role,
      attendanceLevel: user.attendanceLevel || '',
    });
    setEditOpen(true);
  };

  const saveUser = async () => {
    if (!selectedUser) return;
    setSaving(true);
    try {
      await api.patch(`/users/${selectedUser._id}`, {
        email: editForm.email || undefined,
        username: editForm.username || undefined,
        displayName: editForm.displayName,
        phoneNumber: editForm.phoneNumber || undefined,
        role: editForm.role as UserRole,
        attendanceLevel: editForm.attendanceLevel || undefined,
      });
      notifications.show({ title: 'User updated', message: 'The account details were saved.', color: 'green' });
      setEditOpen(false);
      await load(pagination.page);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not update user', message: response.response?.data?.message || 'Unknown error', color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Administration</Text><Title order={2}>Users</Title></div>
        <Button leftSection={<IconPlus size={18} />} onClick={() => setCreateOpen(true)}>Add user</Button>
      </div>

      <div className="table-toolbar">
        <TextInput
          leftSection={<IconSearch size={16} />}
          placeholder="Search users"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') setQuery(search.trim());
          }}
          style={{ width: 280 }}
        />
        <Button variant="light" onClick={() => setQuery(search.trim())}>Search</Button>
        <Select
          placeholder="All roles"
          clearable
          value={role}
          onChange={setRole}
          data={roleOptions}
        />
      </div>

      <div className="table-card">
        <Table.ScrollContainer minWidth={720}>
          <Table verticalSpacing="md" highlightOnHover>
            <Table.Thead>
              <Table.Tr><Table.Th>User</Table.Th><Table.Th>Role</Table.Th><Table.Th>Status</Table.Th><Table.Th>Verified</Table.Th><Table.Th /></Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {users.map((item) => (
                <Table.Tr key={item._id}>
                  <Table.Td>
                    <Text fw={600}>{item.username || '—'}</Text>
                    <Text size="xs" c="dimmed">{item.email || 'No email'}</Text>
                  </Table.Td>
                  <Table.Td><Badge variant="light" tt="capitalize">{item.role.replaceAll('_', ' ')}</Badge></Table.Td>
                  <Table.Td>
                    <Badge color={item.isActive ? 'teal' : 'gray'} variant="dot">
                      {item.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </Table.Td>
                  <Table.Td>{item.isEmailVerified ? 'Verified' : 'Not verified'}</Table.Td>
                  <Table.Td>
                    <Group gap="xs" justify="flex-end">
                      <ActionIcon variant="subtle" color="blue" aria-label={`Edit ${item.username || item.email || 'user'}`} onClick={() => openEdit(item)}>
                        <IconEdit size={17} />
                      </ActionIcon>
                      <Button
                        size="xs"
                        variant="light"
                        color={item.isActive ? 'gray' : 'teal'}
                        onClick={() => void toggleActive(item)}
                      >
                        {item.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
              {!loading && users.length === 0 && (
                <Table.Tr><Table.Td colSpan={5}><Text ta="center" c="dimmed" py="xl">No users found</Text></Table.Td></Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="space-between" p="md">
          <Text size="sm" c="dimmed">{pagination.total} users</Text>
          <Pagination value={pagination.page} total={pagination.totalPages} onChange={(page) => void load(page)} />
        </Group>
      </div>

      <Modal opened={createOpen} onClose={() => setCreateOpen(false)} title="Create user" centered>
        <TextInput label="Email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.currentTarget.value })} />
        <TextInput label="Username" value={form.username} onChange={(event) => setForm({ ...form, username: event.currentTarget.value })} mt="md" />
        <TextInput label="Display name" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.currentTarget.value })} mt="md" />
        <TextInput label="Phone number" placeholder="+977..." value={form.phoneNumber} onChange={(event) => setForm({ ...form, phoneNumber: event.currentTarget.value })} mt="md" />
        <TextInput label="Password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.currentTarget.value })} mt="md" />
        <Select label="Role" value={form.role} onChange={(value) => setForm({ ...form, role: value || 'teacher' })} data={roleOptions} mt="md" />
        {form.role === 'level_coordinator' && <Select label="Attendance level" required value={form.attendanceLevel || null} onChange={(value) => setForm({ ...form, attendanceLevel: value || '' })} data={[{ value: 'nursery_to_3', label: 'Nursery–Class 3' }, { value: 'grades_4_to_7', label: 'Classes 4–7' }, { value: 'grades_8_to_10', label: 'Classes 8–10' }]} mt="md" />}
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button loading={creating} onClick={() => void createUser()} disabled={!form.email || form.password.length < 8 || (form.role === 'level_coordinator' && !form.attendanceLevel)}>Create</Button>
        </Group>
      </Modal>

      <Modal opened={editOpen} onClose={() => setEditOpen(false)} title="Edit user" centered>
        <TextInput label="Email" value={editForm.email} onChange={(event) => setEditForm({ ...editForm, email: event.currentTarget.value })} />
        <TextInput label="Username" value={editForm.username} onChange={(event) => setEditForm({ ...editForm, username: event.currentTarget.value })} mt="md" />
        <TextInput label="Display name" value={editForm.displayName} onChange={(event) => setEditForm({ ...editForm, displayName: event.currentTarget.value })} mt="md" />
        <TextInput label="Phone number" placeholder="+977..." value={editForm.phoneNumber} onChange={(event) => setEditForm({ ...editForm, phoneNumber: event.currentTarget.value })} mt="md" />
        <Select
          label="Role"
          value={editForm.role}
          onChange={(value) => setEditForm({ ...editForm, role: value || 'teacher' })}
          data={roleOptions}
          mt="md"
        />
        {editForm.role === 'level_coordinator' && <Select label="Attendance level" required value={editForm.attendanceLevel || null} onChange={(value) => setEditForm({ ...editForm, attendanceLevel: value || '' })} data={[{ value: 'nursery_to_3', label: 'Nursery–Class 3' }, { value: 'grades_4_to_7', label: 'Classes 4–7' }, { value: 'grades_8_to_10', label: 'Classes 8–10' }]} mt="md" />}
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button loading={saving} onClick={() => void saveUser()} disabled={!editForm.email || (editForm.role === 'level_coordinator' && !editForm.attendanceLevel)}>Save</Button>
        </Group>
      </Modal>
    </div>
  );
}
