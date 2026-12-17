import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import {
  ActionIcon,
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
import { IconEdit, IconPlus, IconSearch } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import type { PaginatedResponse, SchoolClass } from '../types';
import { useAuth } from '../lib/useAuth';

interface ClassForm {
  className: string;
  section: string;
  academicYear: string;
  roomNumber: string;
  description: string;
  classTeacherId: string | null;
  isActive: boolean;
}

const emptyForm: ClassForm = {
  className: '',
  section: '',
  academicYear: '',
  roomNumber: '',
  description: '',
  classTeacherId: null,
  isActive: true,
};

function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) return 'An unexpected error occurred.';
  const message: unknown = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string') return message;
  return error.message;
}

function classTeacherName(reference: SchoolClass['classTeacherId'], teachers: Array<{ _id: string; displayName?: string; username?: string }>) {
  if (!reference) return '—';
  if (typeof reference === 'string') {
    const teacher = teachers.find((item) => item._id === reference);
    return teacher?.displayName || teacher?.username || '—';
  }
  return reference.displayName || reference.username || '—';
}

export function ClassesPage() {
  const { user } = useAuth();
  const canManageClasses = ['admin', 'academic_coordinator', 'academic_head', 'principal'].includes(user?.role || '');
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [academicYears, setAcademicYears] = useState<string[]>([]);
  const [teachers, setTeachers] = useState<Array<{ _id: string; displayName?: string; username?: string }>>([]);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [academicYear, setAcademicYear] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<SchoolClass | null>(null);
  const [form, setForm] = useState<ClassForm>(emptyForm);

  useEffect(() => {
    if (!canManageClasses) return;
    void api.get<PaginatedResponse<{ _id: string; displayName?: string; username?: string }>>('/users', {
      params: { role: 'teacher', page: 1, limit: 100, isActive: true },
    }).then(({ data }) => setTeachers(data.data))
      .catch((error: unknown) => notifications.show({
        title: 'Could not load teacher accounts',
        message: errorMessage(error),
        color: 'red',
      }));
  }, [canManageClasses]);

  useEffect(() => {
    void api.get<PaginatedResponse<{ name: string }>>('/academic-years', {
      params: { page: 1, limit: 100 },
    }).then(({ data }) => {
      setAcademicYears(data.data.map((year) => year.name));
    }).catch((error: unknown) => {
      notifications.show({
        title: 'Could not load academic years',
        message: errorMessage(error),
        color: 'red',
      });
    });
  }, []);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get<PaginatedResponse<SchoolClass>>('/classes', {
        params: {
          page,
          limit: 10,
          search: query || undefined,
          academicYear: academicYear || undefined,
          isActive: activeFilter === null ? undefined : activeFilter === 'true',
        },
      });
      setClasses(data.data);
      setPagination(data.pagination);
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not load classes',
        message: errorMessage(error),
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  }, [query, academicYear, activeFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      academicYear: academicYear || academicYears[0] || '',
    });
    setModalOpen(true);
  };

  const openEdit = (schoolClass: SchoolClass) => {
    setEditing(schoolClass);
    setForm({
      className: schoolClass.className,
      section: schoolClass.section,
      academicYear: schoolClass.academicYear,
      roomNumber: schoolClass.roomNumber || '',
      description: schoolClass.description || '',
      isActive: schoolClass.isActive,
      classTeacherId: typeof schoolClass.classTeacherId === 'string' ? schoolClass.classTeacherId : schoolClass.classTeacherId?._id || null,
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        roomNumber: form.roomNumber || undefined,
        description: form.description || undefined,
        classTeacherId: form.classTeacherId || (editing ? null : undefined),
      };
      if (editing) {
        await api.patch(`/classes/${editing._id}`, payload);
      } else {
        await api.post('/classes', payload);
      }
      notifications.show({
        title: editing ? 'Class updated' : 'Class created',
        message: `${form.className} - ${form.section} was saved successfully.`,
        color: 'green',
      });
      setModalOpen(false);
      setEditing(null);
      setForm(emptyForm);
      await load(editing ? pagination.page : 1);
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not save class',
        message: errorMessage(error),
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  };

  const setActive = async (schoolClass: SchoolClass, isActive: boolean) => {
    try {
      await api.patch(`/classes/${schoolClass._id}/${isActive ? 'activate' : 'deactivate'}`);
      notifications.show({
        title: 'Class status updated',
        message: `${schoolClass.className} - ${schoolClass.section} is now ${isActive ? 'active' : 'inactive'}.`,
        color: 'green',
      });
      await load(pagination.page);
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not update class',
        message: errorMessage(error),
        color: 'red',
      });
    }
  };

  const canSave = Boolean(
    form.className.trim()
    && form.section.trim()
    && form.academicYear.trim(),
  );

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">Academic records</Text>
          <Title order={2}>Classes</Title>
        </div>
        {canManageClasses && (
          <Button leftSection={<IconPlus size={18} />} onClick={openCreate}>
            Add class
          </Button>
        )}
      </div>

      <div className="table-toolbar">
        <TextInput
          leftSection={<IconSearch size={16} />}
          placeholder="Search classes"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') setQuery(search.trim());
          }}
          style={{ width: 280 }}
        />
        <Button variant="light" onClick={() => setQuery(search.trim())}>Search</Button>
        <Select
          placeholder="Academic year"
          clearable
          searchable
          value={academicYear}
          onChange={setAcademicYear}
          data={academicYears.map((year) => ({ value: year, label: year }))}
        />
        <Select
          placeholder="All statuses"
          clearable
          value={activeFilter}
          onChange={setActiveFilter}
          data={[
            { value: 'true', label: 'Active' },
            { value: 'false', label: 'Inactive' },
          ]}
        />
      </div>

      <div className="table-card">
        <Table.ScrollContainer minWidth={820}>
          <Table verticalSpacing="md" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Class</Table.Th>
                <Table.Th>Academic year</Table.Th>
                <Table.Th>Class teacher</Table.Th>
                <Table.Th>Room</Table.Th>
                <Table.Th>Status</Table.Th>
                {canManageClasses && <Table.Th />}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {classes.map((schoolClass) => (
                <Table.Tr key={schoolClass._id}>
                  <Table.Td>
                    <Text fw={700}>{schoolClass.className} - {schoolClass.section}</Text>
                    {schoolClass.description && (
                      <Text size="xs" c="dimmed" lineClamp={1}>{schoolClass.description}</Text>
                    )}
                  </Table.Td>
                  <Table.Td>{schoolClass.academicYear}</Table.Td>
                  <Table.Td>{classTeacherName(schoolClass.classTeacherId, teachers)}</Table.Td>
                  <Table.Td>{schoolClass.roomNumber || '—'}</Table.Td>
                  <Table.Td>
                    <Badge color={schoolClass.isActive ? 'teal' : 'gray'} variant="dot">
                      {schoolClass.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </Table.Td>
                  {canManageClasses && (
                    <Table.Td>
                      <Group gap="xs" justify="flex-end" wrap="nowrap">
                        <ActionIcon
                          variant="subtle"
                          color="blue"
                          aria-label={`Edit ${schoolClass.className} ${schoolClass.section}`}
                          onClick={() => openEdit(schoolClass)}
                        >
                          <IconEdit size={17} />
                        </ActionIcon>
                        <Button
                          size="xs"
                          variant="light"
                          color={schoolClass.isActive ? 'gray' : 'teal'}
                          onClick={() => void setActive(schoolClass, !schoolClass.isActive)}
                        >
                          {schoolClass.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </Group>
                    </Table.Td>
                  )}
                </Table.Tr>
              ))}
              {loading && classes.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={canManageClasses ? 6 : 5}>
                    <Text ta="center" c="dimmed" py="xl">Loading classes…</Text>
                  </Table.Td>
                </Table.Tr>
              )}
              {!loading && classes.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={canManageClasses ? 6 : 5}>
                    <Text ta="center" c="dimmed" py="xl">No classes found</Text>
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="space-between" p="md">
          <Text size="sm" c="dimmed">{pagination.total} classes</Text>
          <Pagination
            value={pagination.page}
            total={Math.max(pagination.totalPages, 1)}
            onChange={(page) => void load(page)}
          />
        </Group>
      </div>

      <Modal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit class' : 'Add class'}
        centered
      >
        <div className="form-grid">
          <TextInput
            label="Class name"
            placeholder="e.g. Grade 5"
            required
            value={form.className}
            onChange={(event) => setForm({ ...form, className: event.currentTarget.value })}
          />
          <TextInput
            label="Section"
            placeholder="e.g. A"
            required
            value={form.section}
            onChange={(event) => setForm({ ...form, section: event.currentTarget.value })}
          />
          {academicYears.length > 0 ? (
            <Select
              label="Academic year"
              required
              searchable
              value={form.academicYear}
              onChange={(value) => setForm({ ...form, academicYear: value || '' })}
              data={academicYears.map((year) => ({ value: year, label: year }))}
            />
          ) : (
            <TextInput
              label="Academic year"
              placeholder="e.g. 2083"
              required
              value={form.academicYear}
              onChange={(event) => setForm({ ...form, academicYear: event.currentTarget.value })}
            />
          )}
          <TextInput
            label="Room number"
            value={form.roomNumber}
            onChange={(event) => setForm({ ...form, roomNumber: event.currentTarget.value })}
          />
        </div>
        <Select
          label="Class teacher"
          mt="md"
          placeholder="Select a designated class teacher"
          searchable
          clearable
          value={form.classTeacherId}
          onChange={(value) => setForm({ ...form, classTeacherId: value })}
          data={teachers.map((teacher) => ({ value: teacher._id, label: teacher.displayName || teacher.username || teacher._id }))}
        />
        <Text size="xs" c="dimmed" mt="xs">Class teacher designation is independent of subject teaching and timetable periods.</Text>
        <TextInput
          label="Description"
          mt="md"
          value={form.description}
          onChange={(event) => setForm({ ...form, description: event.currentTarget.value })}
        />
        <Checkbox
          mt="md"
          label="Active"
          checked={form.isActive}
          onChange={(event) => setForm({ ...form, isActive: event.currentTarget.checked })}
        />
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button loading={saving} onClick={() => void save()} disabled={!canSave}>
            {editing ? 'Save changes' : 'Create'}
          </Button>
        </Group>
      </Modal>
    </div>
  );
}
