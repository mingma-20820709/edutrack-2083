import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Card,
  Group,
  Modal,
  Select,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';

type SessionType = 'morning_coaching' | 'regular' | 'evening_coaching';
const teachingRoles = ['teacher', 'eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach'];
type TimetableDay = 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';
type ViewMode = 'today' | 'week';

interface AcademicYearRef {
  _id: string;
  name: string;
}

interface ClassRef {
  _id: string;
  className: string;
  section: string;
  academicYear: string;
}

interface PeriodRef {
  _id: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
}

interface SubjectRef {
  _id: string;
  name: string;
  subjectType?: 'compulsory' | 'optional';
}

interface TeacherRef {
  _id: string;
  employeeId: string;
  userId: { displayName?: string; username?: string } | string;
}

interface Reference {
  _id: string;
  name?: string;
  className?: string;
  section?: string;
  academicYear?: string;
  periodNumber?: number;
  startTime?: string;
  endTime?: string;
  displayName?: string;
  username?: string;
  employeeId?: string;
  userId?: Reference | string;
}

interface TimetableEntry {
  dayOfWeek: TimetableDay;
  periodId: PeriodRef | string;
  subjectId: SubjectRef | string;
  teacherId: TeacherRef | string;
}

interface LinkedStudent {
  _id: string;
  displayName: string;
  profileImage?: string;
}

interface TimetableSchedule {
  _id: string;
  sessionType: SessionType;
  classId: ClassRef | string;
  academicYearId: AcademicYearRef | string;
  entries: TimetableEntry[];
  students: LinkedStudent[];
}

interface TeacherFreePeriod {
  academicYearId: AcademicYearRef | string;
  sessionType: SessionType;
  dayOfWeek: TimetableDay;
  period: PeriodRef;
}

interface ScheduleBreakRef {
  _id: string;
  name: string;
  startTime: string;
  endTime: string;
}

interface ScheduleBreakRow {
  academicYearId: AcademicYearRef | string;
  sessionType: SessionType;
  scheduleBreak: ScheduleBreakRef;
}

interface MyTimetableResponse {
  role: string;
  currentAcademicYearId?: string | { _id: string };
  currentAcademicYearName?: string;
  message?: string;
  schedules: TimetableSchedule[];
  freePeriods?: TeacherFreePeriod[];
  scheduleBreaks?: ScheduleBreakRow[];
}

interface ScheduleSlot {
  schedule: TimetableSchedule;
  entry: TimetableEntry;
}

interface TimeRow {
  key: string;
  sessionType: SessionType;
  startTime: string;
  endTime: string;
  label: string;
  period?: PeriodRef;
  scheduleBreak?: ScheduleBreakRef;
  schedule?: TimetableSchedule;
  slot?: ScheduleSlot;
  isLeisure: boolean;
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

const sessions: Array<{ value: SessionType | 'all'; label: string }> = [
  { value: 'all', label: 'All sessions' },
  { value: 'morning_coaching', label: 'Morning coaching' },
  { value: 'regular', label: 'Regular school' },
  { value: 'evening_coaching', label: 'Evening coaching' },
];

function idOf(reference: Reference | string | null | undefined) {
  return typeof reference === 'string' ? reference : reference?._id || '';
}

function periodOf(reference: PeriodRef | string) {
  return typeof reference === 'string'
    ? { _id: reference, periodNumber: 0, startTime: '', endTime: '' }
    : reference;
}

function classOf(reference: ClassRef | string) {
  return typeof reference === 'string'
    ? { _id: reference, className: 'Class', section: '', academicYear: '' }
    : reference;
}

function academicYearOf(reference: AcademicYearRef | string) {
  return typeof reference === 'string' ? { _id: reference, name: '' } : reference;
}

function subjectOf(reference: SubjectRef | string) {
  return typeof reference === 'string' ? { _id: reference, name: 'Subject' } : reference;
}

function teacherName(reference: TeacherRef | string) {
  if (typeof reference === 'string') return 'Teacher';
  const account = reference.userId;
  if (typeof account === 'string') return 'Teacher';
  return account.displayName || account.username || 'Teacher';
}

function displayClass(reference: ClassRef | string) {
  const schoolClass = classOf(reference);
  return schoolClass.section
    ? `${schoolClass.className} · ${schoolClass.section}`
    : schoolClass.className;
}

function dayOfToday(): TimetableDay {
  return days[new Date().getDay()].value;
}

function errorText(error: unknown) {
  const response = error as { response?: { data?: { message?: string | string[] } } };
  const message = response.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : message || 'Unknown error';
}

export function MyTimetablePage() {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState<TimetableSchedule[]>([]);
  const [freePeriods, setFreePeriods] = useState<TeacherFreePeriod[]>([]);
  const [scheduleBreaks, setScheduleBreaks] = useState<ScheduleBreakRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [timetableMessage, setTimetableMessage] = useState('');
  const [currentAcademicYearOption, setCurrentAcademicYearOption] = useState<{ value: string; label: string } | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('today');
  const [selectedDay, setSelectedDay] = useState<TimetableDay>(dayOfToday);
  const [selectedYearId, setSelectedYearId] = useState('');
  const [sessionType, setSessionType] = useState<SessionType | 'all'>('regular');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [activeSlot, setActiveSlot] = useState<ScheduleSlot | null>(null);

  useEffect(() => {
    let active = true;
    void api.get<MyTimetableResponse>('/academic-management/my-timetable')
      .then(({ data }) => {
        if (!active) return;
        setSchedules(data.schedules);
        setTimetableMessage(data.message || '');
        const currentYearId = typeof data.currentAcademicYearId === 'string'
          ? data.currentAcademicYearId
          : data.currentAcademicYearId?._id || '';
        const firstScheduleYear = data.schedules[0]
          ? idOf(data.schedules[0].academicYearId)
          : '';
        setCurrentAcademicYearOption(currentYearId ? {
          value: currentYearId,
          label: data.currentAcademicYearName || 'Current academic year',
        } : null);
        setSelectedYearId((selected) => selected || currentYearId || firstScheduleYear || 'all');
        setFreePeriods(data.freePeriods || []);
        setScheduleBreaks(data.scheduleBreaks || []);
        const currentStudentId = data.schedules.flatMap((schedule) => schedule.students)
          .find((student) => student._id)?._id || '';
        setSelectedStudentId((selected) => selected || currentStudentId);
      })
      .catch((error: unknown) => {
        if (active) notifications.show({
          title: 'Could not load your timetable',
          message: errorText(error),
          color: 'red',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const years = useMemo(() => {
    const map = new Map<string, string>();
    for (const schedule of schedules) {
      const year = academicYearOf(schedule.academicYearId);
      if (year._id) map.set(year._id, year.name);
    }
    if (currentAcademicYearOption && !map.has(currentAcademicYearOption.value)) {
      map.set(currentAcademicYearOption.value, currentAcademicYearOption.label);
    }
    return [...map.entries()].map(([value, label]) => ({ value, label }))
      .sort((a, b) => b.label.localeCompare(a.label));
  }, [schedules, currentAcademicYearOption]);

  const students = useMemo(() => {
    const map = new Map<string, LinkedStudent>();
    for (const schedule of schedules) {
      for (const student of schedule.students) map.set(student._id, student);
    }
    return [...map.values()].sort((a, b) => a.displayName.localeCompare(b.displayName));
  }, [schedules]);

  const visibleSchedules = useMemo(() => schedules.filter((schedule) => {
    const year = academicYearOf(schedule.academicYearId);
    const matchesYear = selectedYearId === 'all' || year._id === selectedYearId;
    const matchesSession = sessionType === 'all' || schedule.sessionType === sessionType;
    const matchesStudent = user?.role !== 'parent'
      || schedule.students.some((student) => student._id === selectedStudentId);
    return matchesYear && matchesSession && matchesStudent;
  }), [schedules, selectedYearId, selectedStudentId, sessionType, user?.role]);
  const visibleFreePeriods = useMemo(() => freePeriods.filter((freePeriod) => {
    const year = academicYearOf(freePeriod.academicYearId);
    return (selectedYearId === 'all' || year._id === selectedYearId)
      && (sessionType === 'all' || freePeriod.sessionType === sessionType);
  }), [freePeriods, selectedYearId, sessionType]);
  const visibleScheduleBreaks = useMemo(() => {
    const activeYearSessions = new Set(visibleSchedules.map((schedule) => (
      `${academicYearOf(schedule.academicYearId)._id}:${schedule.sessionType}`
    )));
    return scheduleBreaks.filter((scheduleBreak) => {
      const year = academicYearOf(scheduleBreak.academicYearId);
      return activeYearSessions.has(`${year._id}:${scheduleBreak.sessionType}`);
    });
  }, [scheduleBreaks, visibleSchedules]);

  const slots = useMemo<ScheduleSlot[]>(
    () => visibleSchedules.flatMap((schedule) => schedule.entries.map((entry) => ({ schedule, entry }))),
    [visibleSchedules],
  );

  const periodRows = useMemo(() => {
    const rows = new Map<string, TimeRow>();
    for (const { schedule, entry } of slots) {
      const period = periodOf(entry.periodId);
      const key = `${schedule.sessionType}:${period._id}`;
      rows.set(key, {
        key,
        sessionType: schedule.sessionType,
        startTime: period.startTime,
        endTime: period.endTime,
        label: `Period ${period.periodNumber}`,
        period,
        isLeisure: false,
      });
    }
    for (const freePeriod of visibleFreePeriods) {
      const period = freePeriod.period;
      const key = `${freePeriod.sessionType}:${period._id}`;
      rows.set(key, {
        key,
        sessionType: freePeriod.sessionType,
        startTime: period.startTime,
        endTime: period.endTime,
        label: `Period ${period.periodNumber}`,
        period,
        isLeisure: false,
      });
    }
    for (const item of visibleScheduleBreaks) {
      const scheduleBreak = item.scheduleBreak;
      const key = `${item.sessionType}:break:${scheduleBreak._id}`;
      rows.set(key, {
        key,
        sessionType: item.sessionType,
        startTime: scheduleBreak.startTime,
        endTime: scheduleBreak.endTime,
        label: scheduleBreak.name,
        scheduleBreak,
        isLeisure: false,
      });
    }
    return [...rows.values()].sort((a, b) => (
      a.sessionType.localeCompare(b.sessionType) || a.startTime.localeCompare(b.startTime)
    ));
  }, [slots, visibleFreePeriods, visibleScheduleBreaks]);

  const daySlots = slots.filter(({ entry }) => entry.dayOfWeek === selectedDay)
    .sort((a, b) => periodOf(a.entry.periodId).startTime.localeCompare(periodOf(b.entry.periodId).startTime));
  const dayFreePeriods = visibleFreePeriods.filter((freePeriod) => freePeriod.dayOfWeek === selectedDay);
  const dayRows: TimeRow[] = [
    ...daySlots.map((slot) => ({
      key: `${slot.schedule._id}:${periodOf(slot.entry.periodId)._id}`,
      period: periodOf(slot.entry.periodId),
      schedule: slot.schedule,
      sessionType: slot.schedule.sessionType,
      startTime: periodOf(slot.entry.periodId).startTime,
      endTime: periodOf(slot.entry.periodId).endTime,
      label: `Period ${periodOf(slot.entry.periodId).periodNumber}`,
      slot,
      isLeisure: false,
    })),
    ...dayFreePeriods.map((freePeriod) => ({
      key: `free:${freePeriod.sessionType}:${freePeriod.period._id}`,
      period: freePeriod.period,
      sessionType: freePeriod.sessionType,
      startTime: freePeriod.period.startTime,
      endTime: freePeriod.period.endTime,
      label: `Period ${freePeriod.period.periodNumber}`,
      isLeisure: true,
    })),
    ...visibleScheduleBreaks.map((item) => ({
      key: `${item.sessionType}:break:${item.scheduleBreak._id}`,
      sessionType: item.sessionType,
      startTime: item.scheduleBreak.startTime,
      endTime: item.scheduleBreak.endTime,
      label: item.scheduleBreak.name,
      scheduleBreak: item.scheduleBreak,
      isLeisure: false,
    })),
  ].sort((a, b) => a.startTime.localeCompare(b.startTime));

  const isTeacher = teachingRoles.includes(user?.role || '');
  const noScheduleMessage = timetableMessage || (user?.role === 'parent' && !students.length
    ? 'No linked student with a current class was found.'
    : 'No published timetable is available for these filters.');

  const renderSlot = (slot: ScheduleSlot) => {
    const subject = subjectOf(slot.entry.subjectId);
    const schoolClass = classOf(slot.schedule.classId);
    return (
      <button
        type="button"
        className="timetable-cell"
        onClick={() => setActiveSlot(slot)}
        aria-label={`${subject.name}, ${displayClass(schoolClass)}, ${teacherName(slot.entry.teacherId)}`}
      >
        {isTeacher && <Text size="xs" c="dimmed">{displayClass(schoolClass)}</Text>}
        <Text fw={600} size="sm">{subject.name}</Text>
        {!isTeacher && <Text size="xs" c="dimmed">{teacherName(slot.entry.teacherId)}</Text>}
      </button>
    );
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">Published schedules</Text>
          <Title order={2}>{isTeacher ? 'My timetable' : 'Class timetable'}</Title>
          <Text c="dimmed" size="sm" mt={4}>
            {isTeacher ? 'Your assigned classes, subjects and periods.' : 'Your current class schedule and assigned teachers.'}
          </Text>
        </div>
        <Badge size="lg" variant="light" color="teal">Read only</Badge>
      </div>

      {timetableMessage && (
        <Alert color="yellow" title="Timetable needs attention">
          {timetableMessage}
        </Alert>
      )}

      <Card className="student-filter-panel" padding="lg" radius="lg" withBorder mb="lg">
        <SimpleGrid cols={{ base: 1, sm: 2, lg: user?.role === 'parent' ? 4 : 3 }} spacing="md">
          <Select
            label="Academic year"
            value={selectedYearId}
            onChange={(value) => setSelectedYearId(value || 'all')}
            data={[{ value: 'all', label: 'All academic years' }, ...years]}
          />
          <Select
            label="School session"
            value={sessionType}
            onChange={(value) => setSessionType((value as SessionType | 'all') || 'all')}
            data={sessions}
          />
          <Select
            label="Day"
            value={selectedDay}
            onChange={(value) => value && setSelectedDay(value as TimetableDay)}
            data={days}
          />
          {user?.role === 'parent' && (
            <Select
              label="Child"
              value={selectedStudentId || null}
              onChange={(value) => setSelectedStudentId(value || '')}
              data={students.map((student) => ({ value: student._id, label: student.displayName }))}
              placeholder="Select child"
              disabled={!students.length}
            />
          )}
        </SimpleGrid>
        <Group mt="md" justify="flex-end">
          <SegmentedControl
            value={viewMode}
            onChange={(value) => setViewMode(value as ViewMode)}
            data={[{ label: 'Today', value: 'today' }, { label: 'Weekly', value: 'week' }]}
          />
        </Group>
      </Card>

      <Card className="table-card" padding="lg" radius="lg" withBorder>
        <Group justify="space-between" mb="md">
          <div>
            <Title order={4}>{days.find((day) => day.value === selectedDay)?.label}</Title>
            <Text size="sm" c="dimmed">
              {viewMode === 'today' ? 'Daily schedule' : 'Weekly schedule'}
              {user?.role === 'parent' && students.find((student) => student._id === selectedStudentId)
                ? ` · ${students.find((student) => student._id === selectedStudentId)?.displayName}`
                : ''}
            </Text>
          </div>
          {loading && <Badge variant="light">Loading</Badge>}
        </Group>

        {viewMode === 'today' ? (
          <Table.ScrollContainer minWidth={650}>
            <Table verticalSpacing="md" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Period</Table.Th>
                  <Table.Th>Class / section</Table.Th>
                  <Table.Th>Subject</Table.Th>
                  <Table.Th>{isTeacher ? 'Session' : 'Teacher'}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {dayRows.map((row) => {
                  return (
                    <Table.Tr key={row.key}>
                      <Table.Td>
                        <Text fw={600}>{row.period ? `${row.period.periodNumber}. Period ${row.period.periodNumber}` : row.label}</Text>
                        <Text size="xs" c="dimmed">{row.startTime}–{row.endTime}</Text>
                      </Table.Td>
                      <Table.Td>{row.scheduleBreak ? 'School break' : row.isLeisure ? 'Free period' : displayClass(row.schedule!.classId)}</Table.Td>
                      <Table.Td>{row.scheduleBreak ? row.scheduleBreak.name : row.isLeisure ? <Text c="dimmed">Leisure</Text> : renderSlot(row.slot!)}</Table.Td>
                      <Table.Td>
                        {row.scheduleBreak
                          ? 'Break'
                          : row.isLeisure
                          ? sessions.find((session) => session.value === row.sessionType)?.label
                          : isTeacher
                            ? sessions.find((session) => session.value === row.schedule!.sessionType)?.label
                            : teacherName(row.slot!.entry.teacherId)}
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
                {!loading && !dayRows.length && (
                  <Table.Tr><Table.Td colSpan={4}><Text ta="center" c="dimmed" py="xl">{noScheduleMessage}</Text></Table.Td></Table.Tr>
                )}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        ) : (
          <Table.ScrollContainer minWidth={900}>
            <Table verticalSpacing="sm" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Period</Table.Th>
                  {days.map((day) => <Table.Th key={day.value}>{day.label}</Table.Th>)}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {periodRows.map((row) => {
                  const { key, period, sessionType: rowSession } = row;
                  return (
                  <Table.Tr key={key}>
                    <Table.Td>
                      <Text fw={600}>{period ? `${period.periodNumber}. Period ${period.periodNumber}` : row.label}</Text>
                      <Text size="xs" c="dimmed">{row.startTime}–{row.endTime}</Text>
                      <Text size="xs" c="dimmed">{sessions.find((session) => session.value === rowSession)?.label}</Text>
                    </Table.Td>
                    {days.map((day) => {
                      const slot = slots.find(({ schedule, entry }) => (
                        schedule.sessionType === rowSession
                        && entry.dayOfWeek === day.value
                        && idOf(entry.periodId) === period?._id
                      ));
                      const freePeriod = visibleFreePeriods.find((item) => (
                        item.sessionType === rowSession
                        && item.dayOfWeek === day.value
                        && item.period._id === period?._id
                      ));
                      return (
                        <Table.Td key={day.value}>
                          {slot
                            ? renderSlot(slot)
                            : isTeacher && freePeriod
                              ? <Text size="sm" c="dimmed">Free period · Leisure</Text>
                              : <Text size="sm" c="dimmed">—</Text>}
                        </Table.Td>
                      );
                    })}
                  </Table.Tr>
                  );
                })}
                {!loading && !periodRows.length && (
                  <Table.Tr><Table.Td colSpan={8}><Text ta="center" c="dimmed" py="xl">{noScheduleMessage}</Text></Table.Td></Table.Tr>
                )}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Card>

      {isTeacher && (
        <Alert mt="lg" color="blue" title="Teaching actions">
          Attendance, classwork, homework, assessments and performance screens are not available in this workspace yet.
        </Alert>
      )}

      <Modal opened={Boolean(activeSlot)} onClose={() => setActiveSlot(null)} title="Scheduled period" centered>
        {activeSlot && (
          <Stack>
            <Text fw={700}>{subjectOf(activeSlot.entry.subjectId).name}</Text>
            <Text>{displayClass(activeSlot.schedule.classId)}</Text>
            <Text c="dimmed">
              {days.find((day) => day.value === activeSlot.entry.dayOfWeek)?.label}
              {' · '}
              {periodOf(activeSlot.entry.periodId).startTime}–{periodOf(activeSlot.entry.periodId).endTime}
            </Text>
            <Text c="dimmed">{teacherName(activeSlot.entry.teacherId)}</Text>
          </Stack>
        )}
      </Modal>
    </div>
  );
}
