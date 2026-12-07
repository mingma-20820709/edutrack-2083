import { useEffect, useMemo, useState } from 'react';
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Select,
  SimpleGrid,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';

type SessionType = 'morning_coaching' | 'regular' | 'evening_coaching';

interface AcademicYear {
  _id: string;
  name: string;
  isCurrent?: boolean;
}

interface AcademicPeriod {
  _id: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

interface PeriodSetting {
  className: string;
  periodCount: number;
}

interface ScheduleBreak {
  _id: string;
  name: string;
  startTime: string;
  endTime: string;
}

const gradeNames = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
];

const sessions: Array<{ value: SessionType; label: string }> = [
  { value: 'morning_coaching', label: 'Morning coaching' },
  { value: 'regular', label: 'Regular school' },
  { value: 'evening_coaching', label: 'Evening coaching' },
];

function errorText(error: unknown) {
  const response = error as { response?: { data?: { message?: string | string[] } } };
  const message = response.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : message || 'Unknown error';
}

export function PeriodSettingsPage() {
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [selectedYearId, setSelectedYearId] = useState('');
  const [sessionType, setSessionType] = useState<SessionType>('regular');
  const [settings, setSettings] = useState<PeriodSetting[]>([]);
  const [periods, setPeriods] = useState<AcademicPeriod[]>([]);
  const [periodTimes, setPeriodTimes] = useState<Record<string, { startTime: string; endTime: string }>>({});
  const [scheduleBreaks, setScheduleBreaks] = useState<ScheduleBreak[]>([]);
  const [breakTimes, setBreakTimes] = useState<Record<string, ScheduleBreak>>({});
  const [newBreak, setNewBreak] = useState({ name: '', startTime: '', endTime: '' });
  const [loadingYears, setLoadingYears] = useState(true);
  const [loadedSettingsKey, setLoadedSettingsKey] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingPeriodId, setSavingPeriodId] = useState<string | null>(null);
  const [savingBreakId, setSavingBreakId] = useState<string | null>(null);

  const selectedYear = years.find((year) => year._id === selectedYearId);
  const settingsKey = `${selectedYearId}:${sessionType}`;
  const loadingSettings = Boolean(selectedYearId && loadedSettingsKey !== settingsKey);
  const settingsByClass = useMemo(
    () => new Map(settings.map((setting) => [setting.className, setting.periodCount])),
    [settings],
  );
  const periodsChanged = periods.some((period) => {
    const updated = periodTimes[period._id];
    return updated && (updated.startTime !== period.startTime || updated.endTime !== period.endTime);
  });

  useEffect(() => {
    let active = true;
    void api.get<{ data: AcademicYear[] }>('/academic-years', { params: { page: 1, limit: 100 } })
      .then(({ data }) => {
        if (!active) return;
        setYears(data.data);
        const current = data.data.find((year) => year.isCurrent) || data.data[0];
        setSelectedYearId((selected) => selected || current?._id || '');
      })
      .catch((error: unknown) => {
        if (active) notifications.show({
          title: 'Could not load academic years',
          message: errorText(error),
          color: 'red',
        });
      })
      .finally(() => {
        if (active) setLoadingYears(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedYearId) {
      return;
    }

    let active = true;
    void Promise.all([
      api.get<PeriodSetting[]>('/academic-management/period-settings', {
        params: { academicYearId: selectedYearId, sessionType },
      }),
      api.get<AcademicPeriod[]>('/academic-management/periods', {
        params: { academicYearId: selectedYearId, sessionType },
      }),
      api.get<ScheduleBreak[]>('/academic-management/schedule-breaks', {
        params: { academicYearId: selectedYearId, sessionType },
      }),
    ]).then(([settingsResponse, periodsResponse, breakResponse]) => {
      if (!active) return;
      setSettings(settingsResponse.data);
      setPeriods(periodsResponse.data.filter((period) => period.isActive));
      setPeriodTimes(Object.fromEntries(periodsResponse.data.map((period) => [
        period._id,
        { startTime: period.startTime, endTime: period.endTime },
      ])));
      setScheduleBreaks(breakResponse.data);
      setBreakTimes(Object.fromEntries(breakResponse.data.map((scheduleBreak) => [
        scheduleBreak._id,
        scheduleBreak,
      ])));
    }).catch((error: unknown) => {
      if (active) notifications.show({
        title: 'Could not load period settings',
        message: errorText(error),
        color: 'red',
      });
    }).finally(() => {
      if (active) setLoadedSettingsKey(settingsKey);
    });

    return () => {
      active = false;
    };
  }, [selectedYearId, sessionType, settingsKey]);

  const updatePeriodCount = (className: string, value: string | null) => {
    if (value === null) return;
    const periodCount = Number(value);
    setSettings((current) => current.map((setting) => (
      setting.className === className ? { ...setting, periodCount } : setting
    )));
  };

  const saveSettings = async () => {
    if (!selectedYearId) return;
    setSavingSettings(true);
    try {
      const { data } = await api.put<PeriodSetting[]>('/academic-management/period-settings', {
        academicYearId: selectedYearId,
        sessionType,
        settings,
      });
      setSettings(data);
      notifications.show({
        title: 'Period counts saved',
        message: 'The updated counts now apply to every section in each grade.',
        color: 'teal',
      });
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not save period counts',
        message: errorText(error),
        color: 'red',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const savePeriodTimes = async (period: AcademicPeriod) => {
    const updated = periodTimes[period._id];
    if (!updated) return;
    setSavingPeriodId(period._id);
    try {
      await api.patch(`/academic-management/periods/${period._id}`, updated);
      setPeriods((current) => current.map((item) => (
        item._id === period._id ? { ...item, ...updated } : item
      )));
      notifications.show({
        title: 'Period time saved',
        message: `Period ${period.periodNumber} is updated for this school session.`,
        color: 'teal',
      });
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not save period time',
        message: errorText(error),
        color: 'red',
      });
    } finally {
      setSavingPeriodId(null);
    }
  };

  const createBreak = async () => {
    if (!selectedYearId || !newBreak.name.trim() || !newBreak.startTime || !newBreak.endTime) return;
    setSavingBreakId('new');
    try {
      const { data } = await api.post<ScheduleBreak>('/academic-management/schedule-breaks', {
        academicYearId: selectedYearId,
        sessionType,
        ...newBreak,
        name: newBreak.name.trim(),
      });
      setScheduleBreaks((current) => [...current, data].sort((a, b) => a.startTime.localeCompare(b.startTime)));
      setBreakTimes((current) => ({ ...current, [data._id]: data }));
      setNewBreak({ name: '', startTime: '', endTime: '' });
      notifications.show({
        title: 'Break added',
        message: `${data.name} will appear in class and teacher schedules.`,
        color: 'teal',
      });
    } catch (error: unknown) {
      notifications.show({ title: 'Could not add break', message: errorText(error), color: 'red' });
    } finally {
      setSavingBreakId(null);
    }
  };

  const saveBreak = async (scheduleBreak: ScheduleBreak) => {
    const updated = breakTimes[scheduleBreak._id] || scheduleBreak;
    setSavingBreakId(scheduleBreak._id);
    try {
      const { data } = await api.patch<ScheduleBreak>(
        `/academic-management/schedule-breaks/${scheduleBreak._id}`,
        updated,
      );
      setScheduleBreaks((current) => current.map((item) => item._id === data._id ? data : item)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)));
      setBreakTimes((current) => ({ ...current, [data._id]: data }));
      notifications.show({
        title: 'Break updated',
        message: `${data.name} is updated for this school session.`,
        color: 'teal',
      });
    } catch (error: unknown) {
      notifications.show({ title: 'Could not update break', message: errorText(error), color: 'red' });
    } finally {
      setSavingBreakId(null);
    }
  };

  const removeBreak = async (scheduleBreak: ScheduleBreak) => {
    try {
      await api.delete(`/academic-management/schedule-breaks/${scheduleBreak._id}`);
      setScheduleBreaks((current) => current.filter((item) => item._id !== scheduleBreak._id));
      setBreakTimes((current) => {
        const next = { ...current };
        delete next[scheduleBreak._id];
        return next;
      });
      notifications.show({
        title: 'Break removed',
        message: `${scheduleBreak.name} is no longer shown in schedules.`,
        color: 'teal',
      });
    } catch (error: unknown) {
      notifications.show({ title: 'Could not remove break', message: errorText(error), color: 'red' });
    }
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">School timetable setup</Text>
          <Title order={2}>Period settings</Title>
          <Text c="dimmed" size="sm" mt={4}>Set the period count by grade and the daily start/end time for each period.</Text>
        </div>
        <Badge size="lg" variant="light" color="blue">School-wide settings</Badge>
      </div>

      <Card className="student-filter-panel" padding="lg" radius="lg" withBorder mb="lg">
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          <Select
            label="Academic year"
            value={selectedYearId || null}
            onChange={(value) => {
              setSelectedYearId(value || '');
              if (!value) {
                setSettings([]);
                setPeriods([]);
                setScheduleBreaks([]);
              }
            }}
            data={years.map((year) => ({
              value: year._id,
              label: `${year.name}${year.isCurrent ? ' · Current' : ''}`,
            }))}
            placeholder={loadingYears ? 'Loading years…' : 'Select year'}
            searchable
          />
          <Select
            label="School session"
            value={sessionType}
            onChange={(value) => value && setSessionType(value as SessionType)}
            data={sessions}
          />
        </SimpleGrid>
      </Card>

      <Alert color="blue" mb="lg" title="Changes apply to every section in a grade">
        Nursery through Class 3 can use five or six periods. Classes 4–10 use seven periods. Reducing a grade’s count removes saved timetable entries in periods above the new count.
      </Alert>

      <Card className="table-card" padding="lg" radius="lg" withBorder mb="lg">
        <Group justify="space-between" mb="md">
          <div>
            <Title order={4}>Periods per grade</Title>
            <Text size="sm" c="dimmed">{selectedYear?.name || 'Select an academic year'} · changes affect all sections.</Text>
          </div>
          <Button onClick={() => void saveSettings()} loading={savingSettings} disabled={!selectedYearId || loadingSettings}>
            Save period counts
          </Button>
        </Group>
        <Table verticalSpacing="sm" highlightOnHover>
          <Table.Thead>
            <Table.Tr><Table.Th>Grade</Table.Th><Table.Th>Periods per day</Table.Th></Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {gradeNames.map((className, index) => {
              const isLowerGrade = index < 6;
              const periodCount = settingsByClass.get(className) ?? (isLowerGrade ? 6 : 7);
              return (
                <Table.Tr key={className}>
                  <Table.Td fw={600}>{className}</Table.Td>
                  <Table.Td>
                    {isLowerGrade ? (
                      <Select
                        aria-label={`${className} periods per day`}
                        value={String(periodCount)}
                        onChange={(value) => updatePeriodCount(className, value)}
                        data={[{ value: '5', label: '5 periods' }, { value: '6', label: '6 periods' }]}
                        w={150}
                        disabled={loadingSettings}
                      />
                    ) : (
                      <Text>7 periods</Text>
                    )}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Card>

      <Card className="table-card" padding="lg" radius="lg" withBorder mb="lg">
        <Group justify="space-between" mb="md">
          <div>
            <Title order={4}>Break and tiffin times</Title>
            <Text size="sm" c="dimmed">Named breaks appear across all classes and teacher schedules in this session.</Text>
          </div>
          <Badge variant="light" color="orange">{scheduleBreaks.length} breaks</Badge>
        </Group>
        <Alert color="orange" mb="md">
          Breaks are separate from numbered teaching periods. A break cannot overlap a period or another break.
        </Alert>
        <Table.ScrollContainer minWidth={720}>
          <Table verticalSpacing="sm" highlightOnHover>
            <Table.Thead>
              <Table.Tr><Table.Th>Break name</Table.Th><Table.Th>Starts</Table.Th><Table.Th>Ends</Table.Th><Table.Th /></Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {scheduleBreaks.map((scheduleBreak) => {
                const current = breakTimes[scheduleBreak._id] || scheduleBreak;
                const changed = current.name !== scheduleBreak.name
                  || current.startTime !== scheduleBreak.startTime
                  || current.endTime !== scheduleBreak.endTime;
                return (
                  <Table.Tr key={scheduleBreak._id}>
                    <Table.Td>
                      <TextInput
                        aria-label={`${scheduleBreak.name} break name`}
                        value={current.name}
                        onChange={(event) => setBreakTimes((existing) => ({
                          ...existing,
                          [scheduleBreak._id]: { ...current, name: event.currentTarget.value },
                        }))}
                        w={200}
                      />
                    </Table.Td>
                    <Table.Td>
                      <TextInput
                        type="time"
                        aria-label={`${scheduleBreak.name} start time`}
                        value={current.startTime}
                        onChange={(event) => setBreakTimes((existing) => ({
                          ...existing,
                          [scheduleBreak._id]: { ...current, startTime: event.currentTarget.value },
                        }))}
                        w={130}
                      />
                    </Table.Td>
                    <Table.Td>
                      <TextInput
                        type="time"
                        aria-label={`${scheduleBreak.name} end time`}
                        value={current.endTime}
                        onChange={(event) => setBreakTimes((existing) => ({
                          ...existing,
                          [scheduleBreak._id]: { ...current, endTime: event.currentTarget.value },
                        }))}
                        w={130}
                      />
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs" wrap="nowrap">
                        <Button
                          size="xs"
                          variant="light"
                          onClick={() => void saveBreak(scheduleBreak)}
                          loading={savingBreakId === scheduleBreak._id}
                          disabled={!changed || !current.name.trim() || current.startTime >= current.endTime}
                        >
                          Save
                        </Button>
                        <ActionIcon
                          variant="light"
                          color="red"
                          aria-label={`Remove ${scheduleBreak.name}`}
                          onClick={() => void removeBreak(scheduleBreak)}
                        >
                          <IconTrash size={16} />
                        </ActionIcon>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
              <Table.Tr>
                <Table.Td>
                  <TextInput
                    label="New break"
                    placeholder="Mini tiffin, lunch..."
                    value={newBreak.name}
                    onChange={(event) => setNewBreak({ ...newBreak, name: event.currentTarget.value })}
                  />
                </Table.Td>
                <Table.Td>
                  <TextInput label="Starts" type="time" value={newBreak.startTime} onChange={(event) => setNewBreak({ ...newBreak, startTime: event.currentTarget.value })} />
                </Table.Td>
                <Table.Td>
                  <TextInput label="Ends" type="time" value={newBreak.endTime} onChange={(event) => setNewBreak({ ...newBreak, endTime: event.currentTarget.value })} />
                </Table.Td>
                <Table.Td>
                  <Button
                    leftSection={<IconPlus size={15} />}
                    onClick={() => void createBreak()}
                    loading={savingBreakId === 'new'}
                    disabled={!newBreak.name.trim() || !newBreak.startTime || !newBreak.endTime || newBreak.startTime >= newBreak.endTime}
                  >
                    Add break
                  </Button>
                </Table.Td>
              </Table.Tr>
              {!scheduleBreaks.length && <Table.Tr><Table.Td colSpan={4}><Text c="dimmed" size="sm">No breaks configured yet. Add a tiffin or break interval above.</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>

      <Card className="table-card" padding="lg" radius="lg" withBorder>
        <Group justify="space-between" mb="md">
          <div>
            <Title order={4}>Daily period times</Title>
            <Text size="sm" c="dimmed">Period records contain only their number and time interval; leisure is shown in schedules.</Text>
          </div>
          {periodsChanged && <Badge color="yellow" variant="light">Unsaved time changes</Badge>}
        </Group>
        <Table.ScrollContainer minWidth={720}>
          <Table verticalSpacing="sm" highlightOnHover>
            <Table.Thead>
              <Table.Tr><Table.Th>Period</Table.Th><Table.Th>Starts</Table.Th><Table.Th>Ends</Table.Th><Table.Th /></Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {periods.map((period) => {
                const times = periodTimes[period._id] || period;
                const changed = times.startTime !== period.startTime || times.endTime !== period.endTime;
                return (
                  <Table.Tr key={period._id}>
                    <Table.Td fw={600}>Period {period.periodNumber}</Table.Td>
                    <Table.Td>
                      <TextInput
                        type="time"
                        aria-label={`Period ${period.periodNumber} start time`}
                        value={times.startTime}
                        onChange={(event) => setPeriodTimes((current) => ({
                          ...current,
                          [period._id]: { ...times, startTime: event.currentTarget.value },
                        }))}
                        w={130}
                      />
                    </Table.Td>
                    <Table.Td>
                      <TextInput
                        type="time"
                        aria-label={`Period ${period.periodNumber} end time`}
                        value={times.endTime}
                        onChange={(event) => setPeriodTimes((current) => ({
                          ...current,
                          [period._id]: { ...times, endTime: event.currentTarget.value },
                        }))}
                        w={130}
                      />
                    </Table.Td>
                    <Table.Td>
                      <Button
                        size="xs"
                        variant="light"
                        onClick={() => void savePeriodTimes(period)}
                        loading={savingPeriodId === period._id}
                        disabled={!changed || loadingSettings || !times.startTime || !times.endTime || times.startTime >= times.endTime}
                      >
                        Save time
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
              {!loadingSettings && !periods.length && (
                <Table.Tr><Table.Td colSpan={4}><Text ta="center" c="dimmed" py="xl">No periods are configured for this school session.</Text></Table.Td></Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>
    </div>
  );
}
