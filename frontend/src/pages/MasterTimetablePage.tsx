import { useEffect, useMemo, useState } from 'react';
import NepaliDate from 'nepali-date-converter';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  Drawer,
  Group,
  Loader,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
  TextInput,
  UnstyledButton,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { formatNepaliDate } from '../lib/calendarDates';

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
  classTeacherId?: Reference | string | null;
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

interface TeacherDetail {
  _id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  employeeId: string;
  gender?: 'female' | 'male' | 'other';
  birthplace?: string;
  permanentAddress?: string;
  dateOfBirth?: string;
  phone?: string;
  address?: string;
  qualification?: string;
  joiningDate?: string;
  isActive: boolean;
  userId: {
    _id: string;
    displayName?: string;
    username?: string;
    email?: string;
    phoneNumber?: string;
    occupation?: string;
    employerName?: string;
    workplaceAddress?: string;
    permanentAddress?: string;
    temporaryAddress?: string;
    profileImage?: string;
  };
  assignments: Array<{
    _id: string;
    classId: { className: string; section: string; academicYear: string } | string;
    subjectId: { name: string; code: string } | string;
    academicYearId: { name: string } | string;
  }>;
  periods: Array<{
    sessionType: SessionType;
    dayOfWeek: TimetableDay;
    period: { periodNumber: number; startTime: string; endTime: string } | string;
    subject: { name: string; code: string } | string;
    class: { className: string; section: string; academicYear: string } | string;
    academicYear: { name: string } | string;
  }>;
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

function classTeacherName(reference: Reference | string | null | undefined) {
  if (!reference || typeof reference === 'string') return 'Not assigned';
  return reference.displayName || reference.username || 'Not assigned';
}

function dualCalendarDate(value?: string) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not recorded';
  const englishDate = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC' }).format(date);
  try {
    const localCalendarDate = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12);
    const nepaliDate = new NepaliDate(localCalendarDate).format('YYYY-MM-DD');
    return `${nepaliDate} BS · ${englishDate} AD`;
  } catch {
    return `Nepali date unavailable · ${englishDate} AD`;
  }
}

function nepaliDateFromEnglish(value: string) {
  try {
    return new NepaliDate(new Date(`${value}T12:00:00`)).format('YYYY-MM-DD');
  } catch {
    return 'Outside supported Nepali date range';
  }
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
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);
  const [teacherDetail, setTeacherDetail] = useState<TeacherDetail | null>(null);
  const [loadingTeacher, setLoadingTeacher] = useState(false);
  const [editingTeacherDetails, setEditingTeacherDetails] = useState(false);
  const [savingTeacherDetails, setSavingTeacherDetails] = useState(false);
  const [teacherProfileForm, setTeacherProfileForm] = useState({
    gender: '', birthplace: '', permanentAddress: '', dateOfBirth: '',
  });

  const selectedYear = years.find((year) => year._id === selectedYearId);
  const scheduleKey = `${selectedYearId}:${sessionType}:${dayOfWeek}`;
  const loadingSchedule = Boolean(selectedYearId && selectedYear && loadedScheduleKey !== scheduleKey);
  const timetableByClass = useMemo(
    () => new Map(timetables.map((timetable) => [idOf(timetable.classId), timetable])),
    [timetables],
  );
  const teacherProfileByUserId = useMemo(() => {
    const profiles = new Map<string, string>();
    for (const timetable of timetables) {
      for (const entry of timetable.entries) {
        if (typeof entry.teacherId === 'string') continue;
        const userId = idOf(entry.teacherId.userId);
        if (userId) profiles.set(userId, entry.teacherId._id);
      }
    }
    return profiles;
  }, [timetables]);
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

  useEffect(() => {
    if (!selectedTeacherId) {
      setTeacherDetail(null);
      return;
    }
    let active = true;
    setLoadingTeacher(true);
    void api.get<TeacherDetail>(`/academic-management/teachers/${selectedTeacherId}`)
      .then(({ data }) => {
        if (active) {
          setTeacherDetail(data);
          setEditingTeacherDetails(false);
          setTeacherProfileForm({
            gender: data.gender || '',
            birthplace: data.birthplace || '',
            permanentAddress: data.permanentAddress || '',
            dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth).toISOString().slice(0, 10) : '',
          });
        }
      })
      .catch((error: unknown) => {
        if (active) notifications.show({
          title: 'Could not load teacher details',
          message: error instanceof Error ? error.message : 'Unknown error',
          color: 'red',
        });
      })
      .finally(() => {
        if (active) setLoadingTeacher(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTeacherId]);

  const teacherNameButton = (teacher: Reference | string, profileId = idOf(teacher)) => (
    <UnstyledButton
      type="button"
      onClick={() => profileId && setSelectedTeacherId(profileId)}
      disabled={!profileId}
      style={{ color: 'var(--mantine-color-blue-7)', textAlign: 'left' }}
      aria-label={`View ${teacherName(teacher)} details`}
    >
      <Text size="sm" c="blue.7" td="underline">{teacherName(teacher)}</Text>
    </UnstyledButton>
  );

  const saveTeacherDetails = async () => {
    if (!teacherDetail) return;
    setSavingTeacherDetails(true);
    try {
      const payload = {
        ...teacherProfileForm,
        gender: teacherProfileForm.gender || undefined,
        dateOfBirth: teacherProfileForm.dateOfBirth || undefined,
      };
      await api.patch(
        `/academic-management/teachers/${teacherDetail._id}`,
        payload,
      );
      const { data } = await api.get<TeacherDetail>(`/academic-management/teachers/${teacherDetail._id}`);
      setTeacherDetail(data);
      setEditingTeacherDetails(false);
      notifications.show({ title: 'Teacher profile updated', message: 'Teacher personal details were saved.', color: 'teal' });
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not update teacher details',
        message: error instanceof Error ? error.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setSavingTeacherDetails(false);
    }
  };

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
                    <Table.Td>
                      <Text fw={700}>{classLabel(schoolClass)}</Text>
                      <Group gap={4} wrap="nowrap">
                        <Text size="xs" c="dimmed">Class teacher:</Text>
                        {schoolClass.classTeacherId && typeof schoolClass.classTeacherId !== 'string'
                          ? teacherNameButton(
                            schoolClass.classTeacherId,
                            teacherProfileByUserId.get(schoolClass.classTeacherId._id) || '',
                          )
                          : <Text size="xs" c="dimmed">{classTeacherName(schoolClass.classTeacherId)}</Text>}
                      </Group>
                    </Table.Td>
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
                              {teacherNameButton(entry.teacherId)}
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
      <Drawer
        opened={Boolean(selectedTeacherId)}
        onClose={() => setSelectedTeacherId(null)}
        position="right"
        size="md"
        title="Teacher details"
        classNames={{ content: 'teacher-details-drawer', header: 'teacher-details-drawer-header', body: 'teacher-details-drawer-body' }}
      >
        {loadingTeacher && <Group justify="center" py="xl"><Loader /></Group>}
        {!loadingTeacher && teacherDetail && (
          <Stack gap="md">
            <Group wrap="nowrap" align="center">
              <Avatar src={teacherDetail.userId.profileImage} size={64} radius="xl">
                {teacherDetail.firstName?.[0]}{teacherDetail.lastName?.[0]}
              </Avatar>
              <div>
                <Text fw={700} size="lg">
                  {teacherDetail.userId.displayName || `${teacherDetail.firstName} ${teacherDetail.lastName}`}
                </Text>
                <Text c="dimmed" size="sm">Employee ID: {teacherDetail.employeeId}</Text>
                <Badge mt={4} color={teacherDetail.isActive ? 'teal' : 'gray'}>
                  {teacherDetail.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </Group>
            <Divider />
            <Stack gap="xs">
              <Group justify="space-between">
                <Text fw={600}>Contact and profile</Text>
                <Button size="compact-xs" variant="light" onClick={() => setEditingTeacherDetails((value) => !value)}>
                  {editingTeacherDetails ? 'Cancel edit' : 'Edit personal details'}
                </Button>
              </Group>
              <Text size="sm">Email: {teacherDetail.userId.email || 'Not provided'}</Text>
              <Text size="sm">Phone: {teacherDetail.phone || teacherDetail.userId.phoneNumber || 'Not provided'}</Text>
              <Text size="sm">Username: {teacherDetail.userId.username || 'Not provided'}</Text>
              <Text size="sm">Gender: {teacherDetail.gender ? teacherDetail.gender[0].toUpperCase() + teacherDetail.gender.slice(1) : 'Not recorded'}</Text>
              <Text size="sm">Birthplace: {teacherDetail.birthplace || 'Not recorded'}</Text>
              <Text size="sm">Date of birth: {dualCalendarDate(teacherDetail.dateOfBirth)}</Text>
              <Text size="sm">Qualification: {teacherDetail.qualification || 'Not provided'}</Text>
              <Text size="sm">Joined: {teacherDetail.joiningDate ? formatNepaliDate(teacherDetail.joiningDate) : 'Not recorded'}</Text>
              <Text size="sm">Occupation: {teacherDetail.userId.occupation || 'Not provided'}</Text>
              <Text size="sm">Employer: {teacherDetail.userId.employerName || 'Not provided'}</Text>
              <Text size="sm">Workplace: {teacherDetail.address || teacherDetail.userId.workplaceAddress || 'Not provided'}</Text>
              <Text size="sm">Permanent address: {teacherDetail.permanentAddress || teacherDetail.userId.permanentAddress || 'Not provided'}</Text>
              <Text size="sm">Temporary address: {teacherDetail.userId.temporaryAddress || 'Not provided'}</Text>
            </Stack>
            {editingTeacherDetails && (
              <Stack gap="sm">
                <Select
                  label="Gender"
                  clearable
                  value={teacherProfileForm.gender || null}
                  onChange={(gender) => setTeacherProfileForm({ ...teacherProfileForm, gender: gender || '' })}
                  data={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }, { value: 'other', label: 'Other' }]}
                />
                <TextInput label="Birthplace" value={teacherProfileForm.birthplace} onChange={(event) => setTeacherProfileForm({ ...teacherProfileForm, birthplace: event.currentTarget.value })} />
                <TextInput label="Permanent address" value={teacherProfileForm.permanentAddress} onChange={(event) => setTeacherProfileForm({ ...teacherProfileForm, permanentAddress: event.currentTarget.value })} />
                <TextInput
                  label="Date of birth (English / AD)"
                  type="date"
                  value={teacherProfileForm.dateOfBirth}
                  onChange={(event) => setTeacherProfileForm({ ...teacherProfileForm, dateOfBirth: event.currentTarget.value })}
                />
                {teacherProfileForm.dateOfBirth && (
                  <Text size="sm" c="dimmed">
                    Nepali / BS: {nepaliDateFromEnglish(teacherProfileForm.dateOfBirth)}
                  </Text>
                )}
                <Button onClick={() => void saveTeacherDetails()} loading={savingTeacherDetails}>Save personal details</Button>
              </Stack>
            )}
            <Divider />
            <Stack gap="xs">
              <Text fw={600}>Published timetable periods</Text>
              {teacherDetail.periods.length ? teacherDetail.periods.map((item, index) => {
                const period = typeof item.period === 'string' ? null : item.period;
                const subject = typeof item.subject === 'string' ? null : item.subject;
                const schoolClass = typeof item.class === 'string' ? null : item.class;
                const year = typeof item.academicYear === 'string' ? '' : item.academicYear.name;
                return (
                  <Card key={`${item.dayOfWeek}:${period?.periodNumber || index}:${schoolClass?.className || ''}`} className="teacher-assignment-card" withBorder padding="sm" radius="md">
                    <Text size="sm" fw={600}>
                      {item.dayOfWeek[0].toUpperCase() + item.dayOfWeek.slice(1)} · {sessions.find((session) => session.value === item.sessionType)?.label} · Period {period?.periodNumber ?? '—'}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {subject?.name || 'Subject'} · {schoolClass
                        ? `${schoolClass.className} ${schoolClass.section}`
                        : 'Class section'} · {year || schoolClass?.academicYear || 'Academic year'}
                    </Text>
                    {period && <Text size="xs" c="dimmed">{period.startTime}–{period.endTime}</Text>}
                  </Card>
                );
              }) : <Text size="sm" c="dimmed">No published timetable periods found.</Text>}
            </Stack>
            <Divider />
            <Stack gap="xs">
              <Text fw={600}>Teaching assignments</Text>
              {teacherDetail.assignments.length ? teacherDetail.assignments.map((assignment) => {
                const schoolClass = typeof assignment.classId === 'string' ? null : assignment.classId;
                const subject = typeof assignment.subjectId === 'string' ? null : assignment.subjectId;
                const year = typeof assignment.academicYearId === 'string'
                  ? ''
                  : assignment.academicYearId.name;
                return (
                  <Card key={assignment._id} className="teacher-assignment-card" withBorder padding="sm" radius="md">
                    <Text size="sm" fw={600}>
                      {subject?.name || 'Subject'} · {schoolClass
                        ? `${schoolClass.className} ${schoolClass.section}`
                        : 'Class section'}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {year || schoolClass?.academicYear || 'Academic year'}
                      {subject?.code ? ` · ${subject.code}` : ''}
                    </Text>
                  </Card>
                );
              }) : <Text size="sm" c="dimmed">No active teaching allocations.</Text>}
            </Stack>
          </Stack>
        )}
      </Drawer>
    </div>
  );
}
