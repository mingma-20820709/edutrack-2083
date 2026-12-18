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
import {
  IconCalendar,
  IconCheck,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import type { PaginatedResponse } from '../types';
import { useAuth } from '../lib/useAuth';
import { NepaliDatePicker } from '../components/NepaliDatePicker';
import { formatNepaliDate, toLocalDateInputValue } from '../lib/calendarDates';

type AcademicYearStatus = 'upcoming' | 'active' | 'completed';

interface AcademicYear {
  _id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: AcademicYearStatus;
  isCurrent: boolean;
}

interface AcademicYearForm {
  name: string;
  startDate: string;
  endDate: string;
  status: AcademicYearStatus;
  isCurrent: boolean;
}

const emptyForm: AcademicYearForm = {
  name: '',
  startDate: '',
  endDate: '',
  status: 'upcoming',
  isCurrent: false,
};

function dateInputValue(value: string) {
  return new Date(value).toISOString().slice(0, 10);
}

function isAcademicYearStatus(value: string): value is AcademicYearStatus {
  return value === 'upcoming' || value === 'active' || value === 'completed';
}

function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) return 'An unexpected error occurred.';

  const message: unknown = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string') return message;
  return error.message;
}

export function AcademicYearsPage() {
  const { user } = useAuth();
  const canManageAcademicYears = ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator'].includes(user?.role || '');
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<AcademicYear | null>(null);
  const [form, setForm] = useState<AcademicYearForm>(emptyForm);

  const load = useCallback(async (page = 1) => {
    try {
      const { data } = await api.get<PaginatedResponse<AcademicYear>>(
        '/academic-years',
        {
          params: {
            page,
            limit: 10,
            search: query || undefined,
            status: status || undefined,
          },
        },
      );
      setYears(data.data);
      setPagination(data.pagination);
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not load academic years',
        message: errorMessage(error),
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  }, [query, status]);

  useEffect(() => {
    let cancelled = false;
    api.get<PaginatedResponse<AcademicYear>>('/academic-years', {
      params: {
        page: 1,
        limit: 10,
        search: query || undefined,
        status: status || undefined,
      },
    })
      .then(({ data }) => {
        if (cancelled) return;
        setYears(data.data);
        setPagination(data.pagination);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        notifications.show({
          title: 'Could not load academic years',
          message: errorMessage(error),
          color: 'red',
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query, status]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (year: AcademicYear) => {
    setEditing(year);
    setForm({
      name: year.name,
      startDate: toLocalDateInputValue(year.startDate),
      endDate: toLocalDateInputValue(year.endDate),
      status: year.status,
      isCurrent: year.isCurrent,
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/academic-years/${editing._id}`, form);
      } else {
        await api.post('/academic-years', form);
      }

      notifications.show({
        title: editing ? 'Academic year updated' : 'Academic year created',
        message: `${form.name} was saved successfully.`,
        color: 'green',
      });
      setModalOpen(false);
      setEditing(null);
      setForm(emptyForm);
      await load(editing ? pagination.page : 1);
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not save academic year',
        message: errorMessage(error),
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  };

  const setCurrent = async (year: AcademicYear) => {
    try {
      await api.patch(`/academic-years/${year._id}/set-current`);
      notifications.show({
        title: 'Current year updated',
        message: `${year.name} is now the current academic year.`,
        color: 'green',
      });
      await load(pagination.page);
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not set current year',
        message: errorMessage(error),
        color: 'red',
      });
    }
  };

  const remove = async (year: AcademicYear) => {
    if (!window.confirm(`Delete "${year.name}"? This cannot be undone.`)) return;

    try {
      await api.delete(`/academic-years/${year._id}`);
      notifications.show({
        title: 'Academic year deleted',
        message: `${year.name} was deleted.`,
        color: 'green',
      });
      const page = years.length === 1 && pagination.page > 1
        ? pagination.page - 1
        : pagination.page;
      await load(page);
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not delete academic year',
        message: errorMessage(error),
        color: 'red',
      });
    }
  };

  const canSave = Boolean(
    form.name.trim()
    && form.startDate
    && form.endDate
    && new Date(form.startDate) < new Date(form.endDate)
    && (form.status !== 'completed' || !form.isCurrent),
  );

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">School configuration</Text>
          <Title order={2}>Academic years</Title>
        </div>
        {canManageAcademicYears && (
          <Button leftSection={<IconPlus size={18} />} onClick={openCreate}>
            Add academic year
          </Button>
        )}
      </div>

      <div className="table-toolbar">
        <TextInput
          leftSection={<IconSearch size={16} />}
          placeholder="Search academic years"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              setLoading(true);
              setQuery(search.trim());
            }
          }}
          style={{ width: 320 }}
        />
        <Button
          variant="light"
          onClick={() => {
            setLoading(true);
            setQuery(search.trim());
          }}
          aria-label="Search academic years"
        >
          Search
        </Button>
        <Select
          placeholder="All statuses"
          clearable
          value={status}
          onChange={(value) => {
            setLoading(true);
            setStatus(value);
          }}
          data={[
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'active', label: 'Active' },
            { value: 'completed', label: 'Completed' },
          ]}
        />
      </div>

      <div className="table-card">
        <Table.ScrollContainer minWidth={760}>
          <Table verticalSpacing="md" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Academic year</Table.Th>
                <Table.Th>Start date</Table.Th>
                <Table.Th>End date</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Current</Table.Th>
                {canManageAcademicYears && <Table.Th />}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {years.map((year) => (
                <Table.Tr key={year._id}>
                  <Table.Td><Text fw={700}>{year.name}</Text></Table.Td>
                  <Table.Td>{formatNepaliDate(year.startDate)}</Table.Td>
                  <Table.Td>{formatNepaliDate(year.endDate)}</Table.Td>
                  <Table.Td>
                    <Badge
                      color={year.status === 'active' ? 'teal' : year.status === 'completed' ? 'gray' : 'blue'}
                      variant="light"
                      tt="capitalize"
                    >
                      {year.status}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    {year.isCurrent ? (
                      <Badge color="green" variant="light" leftSection={<IconCheck size={12} />}>
                        Current
                      </Badge>
                    ) : <Text size="sm" c="dimmed">—</Text>}
                  </Table.Td>
                  {canManageAcademicYears && (
                    <Table.Td>
                      <Group gap="xs" justify="flex-end" wrap="nowrap">
                        {!year.isCurrent && year.status !== 'completed' && (
                          <Button
                            size="xs"
                            variant="light"
                            leftSection={<IconCalendar size={14} />}
                            onClick={() => void setCurrent(year)}
                          >
                            Set current
                          </Button>
                        )}
                        <ActionIcon
                          variant="subtle"
                          color="blue"
                          aria-label={`Edit ${year.name}`}
                          onClick={() => openEdit(year)}
                        >
                          <IconEdit size={17} />
                        </ActionIcon>
                        <ActionIcon
                          variant="subtle"
                          color="red"
                          aria-label={`Delete ${year.name}`}
                          onClick={() => void remove(year)}
                        >
                          <IconTrash size={17} />
                        </ActionIcon>
                      </Group>
                    </Table.Td>
                  )}
                </Table.Tr>
              ))}
              {loading && years.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={canManageAcademicYears ? 6 : 5}>
                    <Text ta="center" c="dimmed" py="xl">
                      Loading academic years…
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
              {!loading && years.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={canManageAcademicYears ? 6 : 5}>
                    <Text ta="center" c="dimmed" py="xl">
                      No academic years found
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="space-between" p="md">
          <Text size="sm" c="dimmed">{pagination.total} academic years</Text>
          <Pagination
            value={pagination.page}
            total={Math.max(pagination.totalPages, 1)}
            onChange={(page) => {
              setLoading(true);
              void load(page);
            }}
          />
        </Group>
      </div>

      <Modal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit academic year' : 'Add academic year'}
        centered
      >
        <TextInput
          label="Name"
          placeholder="e.g. 2083"
          required
          maxLength={50}
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.currentTarget.value })}
        />
        <div className="form-grid" style={{ marginTop: 16 }}>
          <NepaliDatePicker
            label="सुरु मिति"
            required
            value={form.startDate ? new Date(`${form.startDate}T12:00:00`) : null}
            onChange={(date) => setForm({ ...form, startDate: date ? toLocalDateInputValue(date) : '' })}
          />
          <NepaliDatePicker
            label="अन्तिम मिति"
            required
            minDate={form.startDate ? new Date(`${form.startDate}T12:00:00`) : undefined}
            value={form.endDate ? new Date(`${form.endDate}T12:00:00`) : null}
            onChange={(date) => setForm({ ...form, endDate: date ? toLocalDateInputValue(date) : '' })}
          />
        </div>
        <Select
          label="Status"
          mt="md"
          value={form.status}
          onChange={(value) => {
            if (!value || !isAcademicYearStatus(value)) return;
            setForm({
              ...form,
              status: value,
              isCurrent: value === 'completed' ? false : form.isCurrent,
            });
          }}
          data={[
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'active', label: 'Active' },
            { value: 'completed', label: 'Completed' },
          ]}
        />
        <Checkbox
          mt="md"
          label="Set as current academic year"
          checked={form.isCurrent}
          disabled={form.status === 'completed'}
          onChange={(event) => setForm({ ...form, isCurrent: event.currentTarget.checked })}
        />
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button loading={saving} onClick={() => void save()} disabled={!canSave}>
            {editing ? 'Save changes' : 'Create'}
          </Button>
        </Group>
      </Modal>
    </div>
  );
}
