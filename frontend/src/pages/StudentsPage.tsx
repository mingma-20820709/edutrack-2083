import { useCallback, useEffect, useState } from 'react';
import {
  Accordion,
  Badge,
  Button,
  Checkbox,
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
import { Link } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import type { PaginatedResponse, Student } from '../types';
import { useAuth } from '../lib/useAuth';

const emptyForm = {
  admissionNumber: '',
  firstName: '',
  middleName: '',
  lastName: '',
  gender: '',
  guardianName: '',
  guardianPhone: '',
  guardianEmail: '',
  bloodGroup: '',
  hobbies: '',
  physicalConditions: '',
  mentalHealthConditions: '',
  permanentAddress: '',
  temporaryAddress: '',
  parentRelationship: 'guardian',
  parentOccupation: '',
  parentEmployerName: '',
  parentWorkplaceAddress: '',
  parentPermanentAddress: '',
  parentTemporaryAddress: '',
  spouseName: '',
  spousePhoneNumber: '',
  spouseOccupation: '',
  spouseEmployerName: '',
  spouseWorkplaceAddress: '',
  createAccount: true,
  createParentAccount: false,
};

interface ParentProfile {
  parent: {
    displayName?: string;
    username?: string;
    email?: string;
    phoneNumber?: string;
  };
  spouse: { name: string; phoneNumber?: string } | null;
  children: Array<Student & { relationship?: string }>;
}

export function StudentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [students, setStudents] = useState<Student[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [parentOpen, setParentOpen] = useState(false);
  const [parentProfile, setParentProfile] = useState<ParentProfile | null>(null);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get<PaginatedResponse<Student>>('/students', {
        params: { page, limit: 10, search: query || undefined, status: status || undefined },
      });
      setStudents(data.data);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  }, [query, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const createStudent = async () => {
    setCreating(true);
    try {
      const { data } = await api.post('/students', {
        ...form,
        gender: form.gender || undefined,
        bloodGroup: form.bloodGroup || undefined,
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
    if (['new', 'promoted', 'repeating', 'failed'].includes(nextStatus)) {
      try {
        await api.post('/student-history/change-status', {
          studentId: student._id,
          status: nextStatus,
        });
        notifications.show({ title: 'Status and history updated', message: `${student.firstName} ${student.lastName} is now ${nextStatus}.`, color: 'green' });
        await load(pagination.page);
      } catch (err: unknown) {
        const response = err as { response?: { data?: { message?: string } } };
        notifications.show({ title: 'Update failed', message: response.response?.data?.message || 'Unknown error', color: 'red' });
      }
      return;
    }
    const action = nextStatus === 'active' ? 'activate'
      : nextStatus === 'inactive' ? 'deactivate'
      : nextStatus === 'transferred' ? 'transfer'
      : 'graduate';
    try {
      await api.patch(`/students/${student._id}/${action}`);
      notifications.show({ title: 'Status updated', message: `${student.firstName} ${student.lastName} is now ${nextStatus}.`, color: 'green' });
      await load(pagination.page);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Update failed', message: response.response?.data?.message || 'Unknown error', color: 'red' });
    }
  };

  const openParents = async (student: Student) => {
    try {
      const { data } = await api.get(`/parent-students/student/${student._id}`);
      if (data.length > 0) {
        const parentId = typeof data[0].parentUserId === 'object'
          ? data[0].parentUserId._id
          : data[0].parentUserId;
        const profile = await api.get(`/parent-students/parent/${parentId}/profile`);
        setParentProfile(profile.data);
        setParentOpen(true);
        return;
      }
      notifications.show({ title: 'No linked parent', message: 'Enable Create parent account when registering this student.', color: 'yellow' });
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not load parent', message: response.response?.data?.message || 'Unknown error', color: 'red' });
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
        {isAdmin && (
          <Button leftSection={<IconPlus size={18} />} onClick={() => setCreateOpen(true)}>Register student</Button>
        )}
      </div>

      <div className="table-toolbar">
        <TextInput
          leftSection={<IconSearch size={16} />}
          placeholder="Search admission number or name"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') setQuery(search.trim());
          }}
          style={{ width: 320 }}
        />
        <Button variant="light" onClick={() => setQuery(search.trim())}>Search</Button>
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
                {isAdmin && <Table.Th />}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {students.map((student) => (
                <Table.Tr key={student._id}>
                  <Table.Td>
                    <Button component={Link} to={`/students/${student._id}`} variant="subtle" size="compact-sm" px={0}>
                      {student.firstName} {student.middleName ? `${student.middleName} ` : ''}{student.lastName}
                    </Button>
                    <Text size="xs" c="dimmed" tt="capitalize">{student.gender || 'Gender not set'}</Text>
                  </Table.Td>
                  <Table.Td><Text ff="monospace" size="sm">{student.admissionNumber}</Text></Table.Td>
                  <Table.Td>
                    {student.guardianName ? (
                      <Button variant="subtle" size="compact-sm" px={0} onClick={() => void openParents(student)}>
                        {student.guardianName}
                      </Button>
                    ) : <Text size="sm">—</Text>}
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
                  {isAdmin && (
                    <Table.Td>
                      <Select
                        aria-label={`Change status for ${student.firstName}`}
                        placeholder="Status"
                        size="xs"
                        value={null}
                        onChange={(value) => value && void changeStatus(student, value)}
                        data={[
                          { value: 'new', label: 'New' },
                          { value: 'active', label: 'Activate' },
                          { value: 'inactive', label: 'Deactivate' },
                          { value: 'promoted', label: 'Promoted / Upgraded' },
                          { value: 'repeating', label: 'Repeated / Downgraded' },
                          { value: 'failed', label: 'Failed' },
                          { value: 'transferred', label: 'Transfer' },
                          { value: 'graduated', label: 'Graduate' },
                        ]}
                        style={{ width: 115 }}
                      />
                    </Table.Td>
                  )}
                </Table.Tr>
              ))}
              {!loading && students.length === 0 && (
                <Table.Tr><Table.Td colSpan={isAdmin ? 6 : 5}><Text ta="center" c="dimmed" py="xl">No students found</Text></Table.Td></Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="space-between" p="md">
          <Text size="sm" c="dimmed">{pagination.total} students</Text>
          <Pagination value={pagination.page} total={pagination.totalPages} onChange={(page) => void load(page)} />
        </Group>
      </div>

      <Modal opened={createOpen} onClose={() => setCreateOpen(false)} title="Register student" centered size="xl">
        <div className="form-grid">
          <TextInput label="Admission number" required value={form.admissionNumber} onChange={(event) => setForm({ ...form, admissionNumber: event.currentTarget.value })} />
          <TextInput label="First name" required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.currentTarget.value })} />
          <TextInput label="Middle name" value={form.middleName} onChange={(event) => setForm({ ...form, middleName: event.currentTarget.value })} />
          <TextInput label="Last name" required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.currentTarget.value })} />
          <Select label="Gender" clearable value={form.gender} onChange={(value) => setForm({ ...form, gender: value || '' })} data={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }, { value: 'other', label: 'Other' }]} />
          <TextInput label="Guardian name" value={form.guardianName} onChange={(event) => setForm({ ...form, guardianName: event.currentTarget.value })} />
          <TextInput label="Guardian phone" value={form.guardianPhone} onChange={(event) => setForm({ ...form, guardianPhone: event.currentTarget.value })} />
          <TextInput label="Guardian email" value={form.guardianEmail} onChange={(event) => setForm({ ...form, guardianEmail: event.currentTarget.value })} />
          <Select label="Guardian relationship" value={form.parentRelationship} onChange={(value) => setForm({ ...form, parentRelationship: value || 'guardian' })}
            data={[{ value: 'mother', label: 'Mother' }, { value: 'father', label: 'Father' }, { value: 'step_mother', label: 'Stepmother' }, { value: 'step_father', label: 'Stepfather' }, { value: 'guardian', label: 'Guardian' }, { value: 'grandparent', label: 'Grandparent' }, { value: 'aunt', label: 'Aunt' }, { value: 'uncle', label: 'Uncle' }, { value: 'other', label: 'Other relative' }, { value: 'neighbor', label: 'Neighbor' }]} />
        </div>
        <Group mt="md">
          <Checkbox
            label="Create student login account"
            checked={form.createAccount}
            onChange={(event) => setForm({ ...form, createAccount: event.currentTarget.checked })}
          />
          <Checkbox
            label="Create or link parent account"
            checked={form.createParentAccount}
            onChange={(event) => setForm({ ...form, createParentAccount: event.currentTarget.checked })}
          />
        </Group>
        <Accordion mt="md">
          <Accordion.Item value="student-health">
            <Accordion.Control>Student health, interests, and addresses</Accordion.Control>
            <Accordion.Panel>
              <div className="form-grid">
                <Select label="Blood group" clearable value={form.bloodGroup || null} onChange={(value) => setForm({ ...form, bloodGroup: value || '' })} data={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} />
                <TextInput label="Hobbies / interests" maxLength={500} value={form.hobbies} onChange={(event) => setForm({ ...form, hobbies: event.currentTarget.value })} />
                <TextInput label="Physical health notes" maxLength={500} value={form.physicalConditions} onChange={(event) => setForm({ ...form, physicalConditions: event.currentTarget.value })} />
                <TextInput label="Mental health / support notes" maxLength={500} value={form.mentalHealthConditions} onChange={(event) => setForm({ ...form, mentalHealthConditions: event.currentTarget.value })} />
                <TextInput label="Permanent address" maxLength={250} value={form.permanentAddress} onChange={(event) => setForm({ ...form, permanentAddress: event.currentTarget.value })} />
                <TextInput label="Temporary address" maxLength={250} value={form.temporaryAddress} onChange={(event) => setForm({ ...form, temporaryAddress: event.currentTarget.value })} />
              </div>
            </Accordion.Panel>
          </Accordion.Item>
          {form.createParentAccount && <Accordion.Item value="parent-work">
            <Accordion.Control>Parent / guardian work and address details</Accordion.Control>
            <Accordion.Panel>
              <div className="form-grid">
                <TextInput label="Occupation" value={form.parentOccupation} onChange={(event) => setForm({ ...form, parentOccupation: event.currentTarget.value })} />
                <TextInput label="Employer / organization" value={form.parentEmployerName} onChange={(event) => setForm({ ...form, parentEmployerName: event.currentTarget.value })} />
                <TextInput label="Workplace address" value={form.parentWorkplaceAddress} onChange={(event) => setForm({ ...form, parentWorkplaceAddress: event.currentTarget.value })} />
                <TextInput label="Permanent address" value={form.parentPermanentAddress} onChange={(event) => setForm({ ...form, parentPermanentAddress: event.currentTarget.value })} />
                <TextInput label="Temporary address" value={form.parentTemporaryAddress} onChange={(event) => setForm({ ...form, parentTemporaryAddress: event.currentTarget.value })} />
                <TextInput label="Spouse / relative name" value={form.spouseName} onChange={(event) => setForm({ ...form, spouseName: event.currentTarget.value })} />
                <TextInput label="Spouse / relative phone" value={form.spousePhoneNumber} onChange={(event) => setForm({ ...form, spousePhoneNumber: event.currentTarget.value })} />
                <TextInput label="Spouse occupation" value={form.spouseOccupation} onChange={(event) => setForm({ ...form, spouseOccupation: event.currentTarget.value })} />
                <TextInput label="Spouse employer" value={form.spouseEmployerName} onChange={(event) => setForm({ ...form, spouseEmployerName: event.currentTarget.value })} />
                <TextInput label="Spouse workplace address" value={form.spouseWorkplaceAddress} onChange={(event) => setForm({ ...form, spouseWorkplaceAddress: event.currentTarget.value })} />
              </div>
            </Accordion.Panel>
          </Accordion.Item>}
        </Accordion>
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button loading={creating} onClick={() => void createStudent()} disabled={!form.admissionNumber || !form.firstName || !form.lastName}>Register</Button>
        </Group>
      </Modal>

      <Modal opened={parentOpen} onClose={() => setParentOpen(false)} title="Parent profile" centered size="lg">
        {parentProfile && (
          <>
            <Text fw={700} size="lg">{parentProfile.parent.displayName || parentProfile.parent.username}</Text>
            <Text size="sm" c="dimmed">{parentProfile.parent.email || parentProfile.parent.phoneNumber || 'No contact details'}</Text>
            {parentProfile.spouse && (
              <div style={{ marginTop: 16 }}>
                <Text fw={600}>Spouse / relative</Text>
                <Text size="sm">{parentProfile.spouse.name}</Text>
                {parentProfile.spouse.phoneNumber && <Text size="sm" c="dimmed">{parentProfile.spouse.phoneNumber}</Text>}
              </div>
            )}
            <Text fw={600} mt="lg">Linked students</Text>
            {parentProfile.children.map((child: Student & { relationship?: string }) => (
              <Group justify="space-between" key={child._id} mt="sm">
                <div>
                  <Text fw={600}>{child.firstName} {child.middleName ? `${child.middleName} ` : ''}{child.lastName}</Text>
                  <Text size="xs" c="dimmed">{child.admissionNumber} · {child.relationship || 'Guardian'}</Text>
                </div>
                <Badge tt="capitalize">{child.status}</Badge>
              </Group>
            ))}
          </>
        )}
      </Modal>
    </div>
  );
}
