import { useCallback, useEffect, useState } from 'react';
import {
  Accordion,
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Group,
  Modal,
  Pagination,
  SegmentedControl,
  Select,
  SimpleGrid,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconArrowsSort, IconPlus, IconSearch } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import type { PaginatedResponse, SchoolClass, Student } from '../types';
import { useAuth } from '../lib/useAuth';
import { formatNepaliDateFromEnglish } from '../lib/calendarDates';

const emptyForm = {
  admissionNumber: '',
  firstName: '',
  middleName: '',
  lastName: '',
  nameNepali: '',
  gender: '',
  dateOfBirth: '',
  livesWith: '',
  address: '',
  guardianName: '',
  guardianNameNepali: '',
  guardianPhone: '',
  guardianEmail: '',
  bloodGroup: '',
  hobbies: '',
  physicalConditions: '',
  mentalHealthConditions: '',
  permanentAddress: '',
  temporaryAddress: '',
  profileImage: '',
  parentRelationship: 'guardian',
  parentOccupation: '',
  parentEmployerName: '',
  parentWorkplaceAddress: '',
  parentPermanentAddress: '',
  parentTemporaryAddress: '',
  parentProfileImage: '',
  spouseName: '',
  spousePhoneNumber: '',
  spouseOccupation: '',
  spouseEmployerName: '',
  spouseWorkplaceAddress: '',
  createAccount: true,
  createParentAccount: false,
};

export function StudentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [className, setClassName] = useState<string | null>(null);
  const [section, setSection] = useState<string | null>(null);
  const [limit, setLimit] = useState('10');
  const [sortBy, setSortBy] = useState<'admissionNumber' | 'firstName' | 'rollNumber' | 'status'>('admissionNumber');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get<PaginatedResponse<Student>>('/students', {
        params: {
          page,
          limit: Number(limit),
          search: query || undefined,
          status: status || undefined,
          className: className || undefined,
          section: section || undefined,
          sortBy,
          sortOrder,
        },
      });
      setStudents(data.data);
      setPagination(data.pagination);
    } finally {
      setLoading(false);
    }
  }, [className, limit, query, section, sortBy, sortOrder, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    void api.get<PaginatedResponse<SchoolClass>>('/classes', { params: { page: 1, limit: 100 } })
      .then(({ data }) => setClasses(data.data))
      .catch((error: unknown) => {
        const response = error as { response?: { data?: { message?: string } } };
        notifications.show({
          title: 'Could not load class filters',
          message: response.response?.data?.message || 'Unknown error',
          color: 'red',
        });
      });
  }, []);

  const createStudent = async () => {
    setCreating(true);
    try {
      const { data } = await api.post('/students', {
        ...form,
        gender: form.gender || undefined,
        dateOfBirth: form.dateOfBirth || undefined,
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

  const statusColor = (value: string) => ({
    active: 'teal',
    inactive: 'gray',
    transferred: 'orange',
    graduated: 'blue',
  }[value] || 'gray');

  const classNames = [...new Set(classes.map((schoolClass) => schoolClass.className))].sort();
  const sections = [...new Set(
    classes
      .filter((schoolClass) => !className || schoolClass.className === className)
      .map((schoolClass) => schoolClass.section),
  )].sort();

  const renderSortHeader = (label: string, field: typeof sortBy) => (
    <Button
      variant="subtle"
      size="compact-sm"
      px={0}
      rightSection={sortBy === field ? (sortOrder === 'asc' ? '↑' : '↓') : <IconArrowsSort size={14} />}
      onClick={() => {
        if (sortBy === field) {
          setSortOrder((order) => order === 'asc' ? 'desc' : 'asc');
        } else {
          setSortBy(field);
          setSortOrder('asc');
        }
      }}
    >
      {label}
    </Button>
  );

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Academic records</Text><Title order={2}>Students</Title></div>
        {isAdmin && (
          <Button leftSection={<IconPlus size={18} />} onClick={() => setCreateOpen(true)}>Register student</Button>
        )}
      </div>

      <Card className="student-filter-panel" padding="lg" radius="lg" withBorder mb="lg">
        <Group justify="space-between" align="center" mb="md">
          <div>
            <Text fw={700}>Find and organize students</Text>
            <Text size="xs" c="dimmed">Filter by class and section, then sort or choose how many records to show.</Text>
          </div>
          <SegmentedControl
            aria-label="Student list view"
            value={viewMode}
            onChange={(value) => setViewMode(value as 'table' | 'cards')}
            data={[{ label: 'Table', value: 'table' }, { label: 'Cards', value: 'cards' }]}
          />
        </Group>
        <div className="student-filter-grid">
          <div className="student-search-control">
            <TextInput
              label="Search"
              leftSection={<IconSearch size={16} />}
              placeholder="Name or admission no."
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') setQuery(search.trim());
              }}
            />
            <Button variant="light" onClick={() => setQuery(search.trim())}>Search</Button>
          </div>
          <Select
            label="Status"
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
          <Select
            label="Class"
            placeholder="All classes"
            clearable
            value={className}
            onChange={(value) => {
              setClassName(value);
              setSection(null);
            }}
            data={classNames}
          />
          <Select
            label="Section"
            placeholder="All sections"
            clearable
            value={section}
            onChange={setSection}
            data={sections}
          />
          <Select
            label="Sort by"
            value={sortBy}
            onChange={(value) => {
              if (value === 'admissionNumber' || value === 'firstName' || value === 'rollNumber' || value === 'status') {
                setSortBy(value);
              }
            }}
            data={[
              { value: 'admissionNumber', label: 'Admission number' },
              { value: 'firstName', label: 'Student name' },
              { value: 'rollNumber', label: 'Roll number' },
              { value: 'status', label: 'Status' },
            ]}
          />
          <Button
            className="student-sort-button"
            variant="light"
            leftSection={<IconArrowsSort size={16} />}
            onClick={() => setSortOrder((order) => order === 'asc' ? 'desc' : 'asc')}
          >
            {sortOrder === 'asc' ? 'Ascending' : 'Descending'}
          </Button>
          <Select
            label="Students per page"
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

      {viewMode === 'table' ? <div className="table-card">
        <Table.ScrollContainer minWidth={980}>
          <Table verticalSpacing="md" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{renderSortHeader('Student', 'firstName')}</Table.Th>
                <Table.Th>{renderSortHeader('Admission no.', 'admissionNumber')}</Table.Th>
                <Table.Th>Class</Table.Th>
                <Table.Th>Section</Table.Th>
                <Table.Th>{renderSortHeader('Roll no.', 'rollNumber')}</Table.Th>
                <Table.Th>Academic year</Table.Th>
                <Table.Th>{renderSortHeader('Status', 'status')}</Table.Th>
                <Table.Th>Account</Table.Th>
                {isAdmin && <Table.Th />}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {students.map((student) => (
                <Table.Tr key={student._id}>
                  <Table.Td>
                    <Group gap="sm" wrap="nowrap">
                      <Avatar src={student.profileImage} radius="xl" size="md" color="violet">
                        {student.firstName[0]}{student.lastName[0]}
                      </Avatar>
                      <div>
                        <Button component={Link} to={`/students/${student._id}`} variant="subtle" size="compact-sm" px={0}>
                          {student.firstName} {student.middleName ? `${student.middleName} ` : ''}{student.lastName}
                        </Button>
                        {student.nameNepali && <Text size="xs" c="dimmed">{student.nameNepali}</Text>}
                        <Text size="xs" c="dimmed" tt="capitalize">{student.gender || 'Gender not set'}</Text>
                      </div>
                    </Group>
                  </Table.Td>
                  <Table.Td><Text ff="monospace" size="sm">{student.admissionNumber}</Text></Table.Td>
                  <Table.Td>{student.currentClassId && typeof student.currentClassId === 'object' ? student.currentClassId.className : '—'}</Table.Td>
                  <Table.Td>{student.currentClassId && typeof student.currentClassId === 'object' ? student.currentClassId.section : '—'}</Table.Td>
                  <Table.Td>{student.rollNumber ?? '—'}</Table.Td>
                  <Table.Td>{student.currentClassId && typeof student.currentClassId === 'object' ? student.currentClassId.academicYear || '—' : '—'}</Table.Td>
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
                <Table.Tr><Table.Td colSpan={isAdmin ? 9 : 8}><Text ta="center" c="dimmed" py="xl">No students found</Text></Table.Td></Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </div> : (
        <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }} spacing="lg">
          {students.map((student) => (
            <Card className="student-roster-card" key={student._id} padding="lg" radius="lg" withBorder>
              <div className="student-profile-cover" />
              <Group justify="space-between" align="flex-end" mt={-48} wrap="nowrap">
                <Avatar src={student.profileImage} radius="xl" size={92} className="family-profile-avatar" color="violet">
                  {student.firstName[0]}{student.lastName[0]}
                </Avatar>
                <Badge color={statusColor(student.status)} variant="light" tt="capitalize" mb="sm">{student.status}</Badge>
              </Group>
              <Button component={Link} to={`/students/${student._id}`} variant="subtle" px={0} size="md" fw={700} mt="md">
                {student.firstName} {student.middleName ? `${student.middleName} ` : ''}{student.lastName}
              </Button>
              {student.nameNepali && <Text size="sm" c="dimmed">{student.nameNepali}</Text>}
              <Text size="sm" c="dimmed" lineClamp={1}>
                Admission no. {student.admissionNumber}{student.gender ? ` · ${student.gender}` : ''}
              </Text>
              <div className="student-academic-summary">
                <div><Text size="xs" c="dimmed">CLASS</Text><Text fw={700}>{student.currentClassId && typeof student.currentClassId === 'object' ? student.currentClassId.className : 'Not assigned'}</Text></div>
                <div><Text size="xs" c="dimmed">SECTION</Text><Text fw={700}>{student.currentClassId && typeof student.currentClassId === 'object' ? student.currentClassId.section : '—'}</Text></div>
                <div><Text size="xs" c="dimmed">ROLL</Text><Text fw={700}>{student.rollNumber ?? '—'}</Text></div>
                <div><Text size="xs" c="dimmed">YEAR</Text><Text fw={700}>{student.currentClassId && typeof student.currentClassId === 'object' ? student.currentClassId.academicYear || '—' : '—'}</Text></div>
              </div>
              <Group justify="space-between" mt="md" align="center" wrap="nowrap">
                <Button component={Link} to={`/students/${student._id}`} variant="light" size="sm">
                  Open student profile
                </Button>
                {isAdmin && <Select
                  aria-label={`Change status for ${student.firstName}`}
                  placeholder="Update status"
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
                  style={{ width: 130 }}
                />}
              </Group>
            </Card>
          ))}
          {!loading && students.length === 0 && <Text c="dimmed" ta="center">No students found</Text>}
        </SimpleGrid>
      )}
      <Group justify="space-between" p="md">
        <Text size="sm" c="dimmed">{pagination.total} students · {pagination.limit} per page</Text>
        <Pagination value={pagination.page} total={Math.max(1, pagination.totalPages)} onChange={(page) => void load(page)} />
      </Group>

      <Modal opened={createOpen} onClose={() => setCreateOpen(false)} title="Register student" centered size="xl">
        <div className="form-grid">
          <TextInput label="Profile photo URL" placeholder="https://..." maxLength={500} value={form.profileImage} onChange={(event) => setForm({ ...form, profileImage: event.currentTarget.value })} />
          <TextInput label="Admission number" required value={form.admissionNumber} onChange={(event) => setForm({ ...form, admissionNumber: event.currentTarget.value })} />
          <TextInput label="First name" required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.currentTarget.value })} />
          <TextInput label="Middle name" value={form.middleName} onChange={(event) => setForm({ ...form, middleName: event.currentTarget.value })} />
          <TextInput label="Last name" required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.currentTarget.value })} />
          <TextInput label="Student name in Nepali" value={form.nameNepali} onChange={(event) => setForm({ ...form, nameNepali: event.currentTarget.value })} />
          <Select label="Gender" clearable value={form.gender} onChange={(value) => setForm({ ...form, gender: value || '' })} data={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }, { value: 'other', label: 'Other' }]} />
          <TextInput label="Date of birth (English / AD)" type="date" value={form.dateOfBirth} onChange={(event) => setForm({ ...form, dateOfBirth: event.currentTarget.value })} />
          {form.dateOfBirth && <Text size="sm" c="dimmed">Nepali / BS: {formatNepaliDateFromEnglish(form.dateOfBirth)}</Text>}
          <TextInput label="Guardian name" value={form.guardianName} onChange={(event) => setForm({ ...form, guardianName: event.currentTarget.value })} />
          <TextInput label="Guardian name in Nepali" value={form.guardianNameNepali} onChange={(event) => setForm({ ...form, guardianNameNepali: event.currentTarget.value })} />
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
                <TextInput label="Parent / guardian profile photo URL" placeholder="https://..." maxLength={500} value={form.parentProfileImage} onChange={(event) => setForm({ ...form, parentProfileImage: event.currentTarget.value })} />
                <Select label="Blood group" clearable value={form.bloodGroup || null} onChange={(value) => setForm({ ...form, bloodGroup: value || '' })} data={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} />
                <TextInput label="Hobbies / interests" maxLength={500} value={form.hobbies} onChange={(event) => setForm({ ...form, hobbies: event.currentTarget.value })} />
                <TextInput label="Physical health notes" maxLength={500} value={form.physicalConditions} onChange={(event) => setForm({ ...form, physicalConditions: event.currentTarget.value })} />
                <TextInput label="Mental health / support notes" maxLength={500} value={form.mentalHealthConditions} onChange={(event) => setForm({ ...form, mentalHealthConditions: event.currentTarget.value })} />
                <TextInput label="Current address" maxLength={250} value={form.address} onChange={(event) => setForm({ ...form, address: event.currentTarget.value })} />
                <TextInput label="Currently lives with" maxLength={100} value={form.livesWith} onChange={(event) => setForm({ ...form, livesWith: event.currentTarget.value })} />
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

    </div>
  );
}
