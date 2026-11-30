import { useEffect, useState } from 'react';
import {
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
import { IconPlus, IconSearch } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import type { PaginatedResponse, Student } from '../types';

const emptyForm = {
  admissionNumber: '',
  firstName: '',
  middleName: '',
  lastName: '',
  gender: '',
  guardianName: '',
  guardianPhone: '',
  guardianEmail: '',
  createAccount: true,
  createParentAccount: false,
};

export function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const load = async (page = pagination.page) => {
    setLoading(true);
    try {
      const { data } = await api.get<PaginatedResponse<Student>>('/students', {
        params: { page, limit: 10, search: search || undefined, status: status || undefined },
      });
      setStudents(data.data);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(1); }, [status]);

  const createStudent = async () => {
    setCreating(true);
    try {
      const { data } = await api.post('/students', {
        ...form,
        gender: form.gender || undefined,
      });
      notifications.show({
        title: 'Student registered',
        message: data.account
          ? `Temporary login username: ${data.account.username}`
          : 'Student record created.',
        color: 'green',
        autoClose: 8000,
      });
      setCreateOpen(false);
      setForm(emptyForm);
      await load(1);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({
        title: 'Could not register student',
        message: response.response?.data?.message || 'Unknown error',
        color: 'red',
      });
    } finally {
      setCreating(false);
    }
  };

  const changeStatus = async (student: Student, nextStatus: string) => {
    const action = nextStatus === 'active' ? 'activate'
      : nextStatus === 'inactive' ? 'deactivate'
      : nextStatus === 'transferred' ? 'transfer'
      : 'graduate';
    try {
      await api.patch(`/students/${student._id}/${action}`);
      notifications.show({ title: 'Status updated', message: `${student.firstName} ${student.lastName} is now ${nextStatus}.`, color: 'green' });
      await load();
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Update failed', message: response.response?.data?.message || 'Unknown error', color: 'red' });
    }
  };

  const statusColor = (value: string) => ({
    active: 'teal',
    inactive: 'gray',
    transferred: 'orange',
    graduated: 'blue',
  }[value] || 'gray');

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Academic records</Text><Title order={2}>Students</Title></div>
        <Button leftSection={<IconPlus size={18} />} onClick={() => setCreateOpen(true)}>Register student</Button>
      </div>

      <div className="table-toolbar">
        <TextInput
          leftSection={<IconSearch size={16} />}
          placeholder="Search admission number or name"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          onKeyDown={(event) => event.key === 'Enter' && void load(1)}
          style={{ width: 320 }}
        />
        <Select
          placeholder="All statuses"
          clearable
          value={status}
          onChange={setStatus}
          data={[
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
            { value: 'transferred', label: 'Transferred' },
            { value: 'graduated', label: 'Graduated' },
          ]}
        />
      </div>

      <div className="table-card">
        <Table.ScrollContainer minWidth={820}>
          <Table verticalSpacing="md" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Student</Table.Th>
                <Table.Th>Admission no.</Table.Th>
                <Table.Th>Guardian</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Account</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {students.map((student) => (
                <Table.Tr key={student._id}>
                  <Table.Td>
                    <Text fw={700}>{student.firstName} {student.middleName ? `${student.middleName} ` : ''}{student.lastName}</Text>
                    <Text size="xs" c="dimmed" tt="capitalize">{student.gender || 'Gender not set'}</Text>
                  </Table.Td>
                  <Table.Td><Text ff="monospace" size="sm">{student.admissionNumber}</Text></Table.Td>
                  <Table.Td>
                    <Text size="sm">{student.guardianName || '—'}</Text>
                    <Text size="xs" c="dimmed">{student.guardianPhone || student.guardianEmail || '—'}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Badge color={statusColor(student.status)} variant="dot" tt="capitalize">{student.status}</Badge>
                  </Table.Td>
                  <Table.Td>
                    {student.userId ? (
                      <Text size="sm">{typeof student.userId === 'object' ? student.userId.username || 'Linked' : 'Linked'}</Text>
                    ) : <Text size="sm" c="dimmed">No account</Text>}
                  </Table.Td>
                  <Table.Td>
                    <Select
                      aria-label={`Change status for ${student.firstName}`}
                      placeholder="Status"
                      size="xs"
                      value={null}
                      onChange={(value) => value && void changeStatus(student, value)}
                      data={[
                        { value: 'active', label: 'Activate' },
                        { value: 'inactive', label: 'Deactivate' },
                        { value: 'transferred', label: 'Transfer' },
                        { value: 'graduated', label: 'Graduate' },
                      ]}
                      style={{ width: 115 }}
                    />
                  </Table.Td>
                </Table.Tr>
              ))}
              {!loading && students.length === 0 && (
                <Table.Tr><Table.Td colSpan={6}><Text ta="center" c="dimmed" py="xl">No students found</Text></Table.Td></Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="space-between" p="md">
          <Text size="sm" c="dimmed">{pagination.total} students</Text>
          <Pagination value={pagination.page} total={pagination.totalPages} onChange={(page) => void load(page)} />
        </Group>
      </div>

      <Modal opened={createOpen} onClose={() => setCreateOpen(false)} title="Register student" centered size="lg">
        <div className="form-grid">
          <TextInput label="Admission number" required value={form.admissionNumber} onChange={(event) => setForm({ ...form, admissionNumber: event.currentTarget.value })} />
          <TextInput label="First name" required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.currentTarget.value })} />
          <TextInput label="Middle name" value={form.middleName} onChange={(event) => setForm({ ...form, middleName: event.currentTarget.value })} />
          <TextInput label="Last name" required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.currentTarget.value })} />
          <Select label="Gender" clearable value={form.gender} onChange={(value) => setForm({ ...form, gender: value || '' })} data={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }, { value: 'other', label: 'Other' }]} />
          <TextInput label="Guardian name" value={form.guardianName} onChange={(event) => setForm({ ...form, guardianName: event.currentTarget.value })} />
          <TextInput label="Guardian phone" value={form.guardianPhone} onChange={(event) => setForm({ ...form, guardianPhone: event.currentTarget.value })} />
          <TextInput label="Guardian email" value={form.guardianEmail} onChange={(event) => setForm({ ...form, guardianEmail: event.currentTarget.value })} />
        </div>
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button loading={creating} onClick={() => void createStudent()} disabled={!form.admissionNumber || !form.firstName || !form.lastName}>Register</Button>
        </Group>
      </Modal>
    </div>
  );
}
