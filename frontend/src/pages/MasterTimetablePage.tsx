import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Card,
  Group,
  Select,
  SimpleGrid,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';

type SessionType = 'morning_coaching' | 'regular' | 'evening_coaching';
type TimetableDay = 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';

interface AcademicYear {
  _id: string;
  name: string;
  isCurrent?: boolean;
}

interface SchoolClass {
  _id: string;
  className: string;
  section: string;
  academicYear: string;
}

interface Reference {
  _id: string;
  name?: string;
  periodNumber?: number;
  startTime?: string;
  endTime?: string;
  displayName?: string;
  username?: string;
  userId?: Reference | string;
  employeeId?: string;
  subjectType?: 'compulsory' | 'optional';
}

interface TimetableEntry {
  dayOfWeek: TimetableDay;
  periodId: Reference | string;
  subjectId: Reference | string;
  teacherId: Reference | string;
}

interface TimetableRecord {
  _id: string;
  sessionType: SessionType;
  classId: SchoolClass | string;
  entries: TimetableEntry[];
}

interface AcademicPeriod {
  _id: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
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

const days: Array<{ value: TimetableDay; label: string }> = [
  { value: 'sunday', label: 'Sunday' },
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
];

const sessions: Array<{ value: SessionType; label: string }> = [
  { value: 'morning_coaching', label: 'Morning coaching' },
  { value: 'regular', label: 'Regular school' },
  { value: 'evening_coaching', label: 'Evening coaching' },
];

function idOf(reference: Reference | string | null | undefined) {
  return typeof reference === 'string' ? reference : reference?._id || '';
}

function subjectName(reference: Reference | string) {
  return typeof reference === 'string' ? 'Subject' : reference.name || 'Subject';
}

function teacherName(reference: Reference | string) {
  if (typeof reference === 'string') return 'Teacher';
  const account = reference.userId;
  if (!account || typeof account === 'string') return 'Teacher';
  return account.displayName || account.username || 'Teacher';
}

function classLabel(reference: SchoolClass | string) {
  return typeof reference === 'string'
    ? 'Class section'
    : `${reference.className} · ${reference.section}`;
}

export function MasterTimetablePage() {
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [selectedYearId, setSelectedYearId] = useState('');
  const [sessionType, setSessionType] = useState<SessionType>('regular');
  const [dayOfWeek, setDayOfWeek] = useState<TimetableDay>('monday');
  const [classFilter, setClassFilter] = useState('all');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [periods, setPeriods] = useState<AcademicPeriod[]>([]);
  const [scheduleBreaks, setScheduleBreaks] = useState<ScheduleBreak[]>([]);
  const [periodSettings, setPeriodSettings] = useState<PeriodSetting[]>([]);
  const [timetables, setTimetables] = useState<TimetableRecord[]>([]);
  const [loadingYears, setLoadingYears] = useState(true);
  const [loadedScheduleKey, setLoadedScheduleKey] = useState('');

  const selectedYear = years.find((year) => year._id === selectedYearId);
  const scheduleKey = `${selectedYearId}:${sessionType}:${dayOfWeek}`;
  const loadingSchedule = Boolean(selectedYearId && selectedYear && loadedScheduleKey !== scheduleKey);
  const timetableByClass = useMemo(
    () => new Map(timetables.map((timetable) => [idOf(timetable.classId), timetable])),
    [timetables],
  );
  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => a.className.localeCompare(b.className, undefined, { numeric: true })
      || a.section.localeCompare(b.section)),
    [classes],
  );
  const classOptions = useMemo(
    () => [...new Set(classes.map((schoolClass) => schoolClass.className))]
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [classes],
  );
  const sectionOptions = useMemo(
    () => [...new Set(classes
      .filter((schoolClass) => classFilter === 'all' || schoolClass.className === classFilter)
      .map((schoolClass) => schoolClass.section))]
      .sort(),
    [classes, classFilter],
  );
  const visibleClasses = useMemo(
    () => sortedClasses.filter((schoolClass) => (
      (classFilter === 'all' || schoolClass.className === classFilter)
      && (sectionFilter === 'all' || schoolClass.section === sectionFilter)
    )),
    [sortedClasses, classFilter, sectionFilter],
  );
  const periodCountByClass = useMemo(
    () => new Map(periodSettings.map((setting) => [setting.className, setting.periodCount])),
    [periodSettings],
  );
  const timelineColumns = useMemo(() => [
    ...periods.map((period) => ({
      key: `period:${period._id}`,
      kind: 'period' as const,
      period,
      startTime: period.startTime,
      endTime: period.endTime,
    })),
    ...scheduleBreaks.map((scheduleBreak) => ({
      key: `break:${scheduleBreak._id}`,
      kind: 'break' as const,
      scheduleBreak,
      startTime: scheduleBreak.startTime,
      endTime: scheduleBreak.endTime,
    })),
  ].sort((a, b) => a.startTime.localeCompare(b.startTime)), [periods, scheduleBreaks]);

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
          message: error instanceof Error ? error.message : 'Unknown error',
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
    if (!selectedYearId || !selectedYear) {
      return;
    }

    let active = true;
    void Promise.all([
      api.get<{ data: SchoolClass[] }>('/classes', {
        params: { page: 1, limit: 100, academicYear: selectedYear.name, isActive: true },
      }),
      api.get<AcademicPeriod[]>('/academic-management/periods', {
        params: { academicYearId: selectedYearId, sessionType },
      }),
      api.get<PeriodSetting[]>('/academic-management/period-settings', {
        params: { academicYearId: selectedYearId, sessionType },
      }),
      api.get<ScheduleBreak[]>('/academic-management/schedule-breaks', {
        params: { academicYearId: selectedYearId, sessionType },
      }),
      api.get<TimetableRecord[]>('/academic-management/timetables', {
        params: {
          academicYearId: selectedYearId,
          status: 'published',
          sessionType,
          dayOfWeek,
        },
      }),
    ]).then(([classResponse, periodResponse, settingsResponse, breakResponse, timetableResponse]) => {
      if (!active) return;
      setClasses(classResponse.data.data);
      setPeriods(periodResponse.data);
      setPeriodSettings(settingsResponse.data);
      setScheduleBreaks(breakResponse.data);
      setTimetables(timetableResponse.data);
    }).catch((error: unknown) => {
      if (active) notifications.show({
        title: 'Could not load master timetable',
        message: error instanceof Error ? error.message : 'Unknown error',
        color: 'red',
      });
    }).finally(() => {
      if (active) setLoadedScheduleKey(scheduleKey);
    });

    return () => {
      active = false;
    };
  }, [dayOfWeek, scheduleKey, selectedYear, selectedYearId, sessionType]);

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">Published schedules</Text>
          <Title order={2}>Master timetable</Title>
          <Text c="dimmed" size="sm" mt={4}>Each cell shows the subject and assigned teacher for a section.</Text>
        </div>
        <Badge size="lg" variant="light" color="teal">
          {sessions.find((session) => session.value === sessionType)?.label}
        </Badge>
      </div>

      <Card className="student-filter-panel" padding="lg" radius="lg" withBorder mb="lg">
        <SimpleGrid cols={{ base: 1, md: 2, xl: 5 }} spacing="md">
          <Select
            label="Academic year"
            value={selectedYearId || null}
            onChange={(value) => {
              setSelectedYearId(value || '');
              if (!value) {
                setClasses([]);
                setPeriods([]);
                setScheduleBreaks([]);
                setPeriodSettings([]);
                setTimetables([]);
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
          <Select
            label="Day"
            value={dayOfWeek}
            onChange={(value) => value && setDayOfWeek(value as TimetableDay)}
            data={days}
          />
          <Select
            label="Grade"
            value={classFilter}
            onChange={(value) => {
              setClassFilter(value || 'all');
              setSectionFilter('all');
            }}
            data={[{ value: 'all', label: 'All grades' }, ...classOptions.map((name) => ({ value: name, label: name }))]}
          />
          <Select
            label="Section"
            value={sectionFilter}
            onChange={(value) => setSectionFilter(value || 'all')}
            data={[{ value: 'all', label: 'All sections' }, ...sectionOptions.map((section) => ({ value: section, label: section }))]}
          />
        </SimpleGrid>
      </Card>

      {!loadingYears && !years.length && (
        <Alert color="yellow" title="No academic year available">
          Create an academic year before publishing timetables.
        </Alert>
      )}

      {selectedYearId && periods.length === 0 && !loadingSchedule && (
        <Alert color="yellow" title="No periods configured">
          Configure periods for this academic year and session before displaying a timetable.
        </Alert>
      )}

      <Card className="table-card" padding="lg" radius="lg" withBorder>
        <Group justify="space-between" mb="md">
          <div>
            <Title order={4}>{selectedYear?.name || 'Master timetable'}</Title>
            <Text size="sm" c="dimmed">
              {days.find((day) => day.value === dayOfWeek)?.label} · {visibleClasses.length} active sections
            </Text>
          </div>
          {loadingSchedule && <Badge variant="light">Loading</Badge>}
        </Group>
        <Table.ScrollContainer minWidth={Math.max(800, 200 + timelineColumns.length * 190)}>
          <Table verticalSpacing="sm" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Class / section</Table.Th>
                {timelineColumns.map((column) => (
                  <Table.Th key={column.key} style={{ minWidth: 170 }}>
                    <Text fw={700}>{column.kind === 'period' ? `Period ${column.period.periodNumber}` : column.scheduleBreak.name}</Text>
                    <Text size="xs" c="dimmed">{column.startTime}–{column.endTime}</Text>
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {visibleClasses.map((schoolClass) => {
                const timetable = timetableByClass.get(schoolClass._id);
                const defaultCount = ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3'].includes(schoolClass.className) ? 6 : 7;
                const configuredCount = periodCountByClass.get(schoolClass.className) ?? defaultCount;
                return (
                  <Table.Tr key={schoolClass._id}>
                    <Table.Td fw={700}>{classLabel(schoolClass)}</Table.Td>
                    {timelineColumns.map((column) => {
                      if (column.kind === 'break') {
                        return (
                          <Table.Td key={column.key}>
                            <Text fw={600} c="orange">{column.scheduleBreak.name}</Text>
                            <Text size="sm" c="dimmed">Break</Text>
                          </Table.Td>
                        );
                      }
                      const { period } = column;
                      const entry = timetable?.entries.find((candidate) => (
                        candidate.dayOfWeek === dayOfWeek && idOf(candidate.periodId) === period._id
                      ));
                      return (
                        <Table.Td key={column.key}>
                          {entry ? (
                            <>
                              <Text fw={600}>{subjectName(entry.subjectId)}</Text>
                              <Text size="sm" c="dimmed">{teacherName(entry.teacherId)}</Text>
                            </>
                          ) : (
                            <Text size="sm" c="dimmed">
                              {period.periodNumber > configuredCount
                                ? '—'
                                : timetable ? 'Leisure' : '—'}
                            </Text>
                          )}
                        </Table.Td>
                      );
                    })}
                  </Table.Tr>
                );
              })}
              {!loadingSchedule && sortedClasses.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={Math.max(1, timelineColumns.length + 1)}>
                    <Text ta="center" c="dimmed" py="xl">No active class sections were found for this year.</Text>
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>
    </div>
  );
}
