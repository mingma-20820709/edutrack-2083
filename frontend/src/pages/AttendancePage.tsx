<<<<<<< HEAD
import { useCallback, useEffect, useMemo, useState } from 'react';
import NepaliDate from 'nepali-date-converter';
import axios from 'axios';
import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Select,
  SimpleGrid,
  Switch,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import {
  IconCalendarStats,
  IconChevronLeft,
  IconChevronRight,
  IconDeviceFloppy,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';
import { StudentProfileModal } from '../components/StudentProfileModal';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';
const teachingRoles = ['teacher', 'eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach'];

interface AttendanceClass {
  _id: string;
  className: string;
  section: string;
  academicYear: string;
}

interface AttendanceStudent {
  studentId: string;
  admissionNumber: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  nameNepali?: string;
  rollNumber?: number;
  status?: AttendanceStatus;
  remarks?: string;
}

interface DailyAttendance {
  dateKey: string;
  isMarked: boolean;
  markedAt?: string;
  students: AttendanceStudent[];
}

interface AttendanceDaySummary {
  dateKey: string;
  total: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
}

interface AbsenceRanking {
  rank: number;
  studentId: string;
  admissionNumber: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  nameNepali?: string;
  rollNumber?: number;
  absentDays: number;
}

interface NepaliMonth {
  year: number;
  month: number;
}

const weekDays = ['आइत', 'सोम', 'मंगल', 'बुध', 'बिही', 'शुक्र', 'शनि'];
const statusOptions: Array<{ value: AttendanceStatus; label: string }> = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'late', label: 'Late' },
  { value: 'leave', label: 'Leave' },
];

function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) return 'An unexpected error occurred.';
  const message: unknown = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string') return message;
  return error.message;
}

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function monthDayCount(year: number, month: number) {
  const firstDay = new NepaliDate(year, month, 1).toJsDate();
  const nextMonth = new NepaliDate(year, month + 1, 1).toJsDate();
  return Math.round((nextMonth.getTime() - firstDay.getTime()) / 86_400_000);
}

function nepaliDateForKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new NepaliDate(new Date(year, month - 1, day, 12));
}

function statusColor(status: AttendanceStatus) {
  switch (status) {
    case 'present': return 'teal';
    case 'absent': return 'red';
    case 'late': return 'orange';
    case 'leave': return 'blue';
  }
}

export function AttendancePage() {
  const { user } = useAuth();
  const canEdit = teachingRoles.includes(user?.role || '');
  const today = new NepaliDate();
  const [classes, setClasses] = useState<AttendanceClass[]>([]);
  const [classId, setClassId] = useState<string | null>(null);
  const [month, setMonth] = useState<NepaliMonth>({
    year: today.getYear(),
    month: today.getMonth(),
  });
  const [selectedDate, setSelectedDate] = useState(dateKey(today.toJsDate()));
  const [daily, setDaily] = useState<DailyAttendance | null>(null);
  const [attendanceStarted, setAttendanceStarted] = useState(false);
  const [rows, setRows] = useState<AttendanceStudent[]>([]);
  const [monthRecords, setMonthRecords] = useState<AttendanceDaySummary[]>([]);
  const [absenceRanking, setAbsenceRanking] = useState<AbsenceRanking[]>([]);
  const [loadedDailyKey, setLoadedDailyKey] = useState('');
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileStudentId, setProfileStudentId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void api.get<AttendanceClass[]>('/daily-records/classes').then(({ data }) => {
      if (!active) return;
      setClasses(data);
      setClassId((current) => current || data[0]?._id || null);
    }).catch((error: unknown) => {
      notifications.show({
        title: 'Could not load attendance classes',
        message: errorMessage(error),
        color: 'red',
      });
    }).finally(() => {
      if (active) setLoadingClasses(false);
    });
    return () => { active = false; };
  }, []);

  const fetchMonth = useCallback(async () => {
    if (!classId) return [];
    const first = new NepaliDate(month.year, month.month, 1);
    const last = new NepaliDate(month.year, month.month, monthDayCount(month.year, month.month));
    const { data } = await api.get<AttendanceDaySummary[]>(
      `/daily-records/classes/${classId}/dates`,
      { params: { from: dateKey(first.toJsDate()), to: dateKey(last.toJsDate()) } },
    );
    return data;
  }, [classId, month]);

  const fetchAbsenceRanking = useCallback(async () => {
    if (!classId) return [];
    const first = new NepaliDate(month.year, month.month, 1);
    const last = new NepaliDate(month.year, month.month, monthDayCount(month.year, month.month));
    const { data } = await api.get<AbsenceRanking[]>(`/daily-records/classes/${classId}/absence-ranking`, {
      params: { from: dateKey(first.toJsDate()), to: dateKey(last.toJsDate()) },
    });
    return data;
  }, [classId, month]);

  useEffect(() => {
    let active = true;
    void fetchMonth().then((records) => {
      if (active) setMonthRecords(records);
    }).catch((error: unknown) => {
      if (active) {
        notifications.show({
          title: 'Could not load monthly attendance',
          message: errorMessage(error),
          color: 'red',
        });
      }
    });
    return () => { active = false; };
  }, [fetchMonth]);

  useEffect(() => {
    let active = true;
    void fetchAbsenceRanking().then((data) => { if (active) setAbsenceRanking(data); }).catch((error: unknown) => {
      if (active) notifications.show({ title: 'Could not load absence ranking', message: errorMessage(error), color: 'red' });
    });
    return () => { active = false; };
  }, [fetchAbsenceRanking]);

  useEffect(() => {
    if (!classId) {
      setAttendanceStarted(false);
      return;
    }
    let active = true;
    const requestKey = `${classId}:${selectedDate}`;
    setAttendanceStarted(false);
    void api.get<DailyAttendance>(`/daily-records/classes/${classId}`, {
      params: { date: selectedDate },
    }).then(({ data }) => {
      if (!active) return;
      setDaily(data);
      setAttendanceStarted(data.isMarked);
      setRows(data.students.map((student) => ({
        ...student,
        status: student.status,
      })));
    }).catch((error: unknown) => {
      if (!active) return;
      notifications.show({
        title: 'Could not load daily attendance',
        message: errorMessage(error),
        color: 'red',
      });
      setDaily(null);
      setAttendanceStarted(false);
      setRows([]);
    }).finally(() => {
      if (active) setLoadedDailyKey(requestKey);
    });
    return () => { active = false; };
  }, [canEdit, classId, selectedDate]);

  const dailyRequestKey = `${classId || ''}:${selectedDate}`;
  const loadingDaily = Boolean(classId && loadedDailyKey !== dailyRequestKey);
  const selectedClass = classes.find((schoolClass) => schoolClass._id === classId);
  const summariesByDate = useMemo(
    () => new Map(monthRecords.map((record) => [record.dateKey, record])),
    [monthRecords],
  );
  const monthStart = new NepaliDate(month.year, month.month, 1);
  const daysInMonth = monthDayCount(month.year, month.month);
  const calendarCells = [
    ...Array.from({ length: monthStart.getDay() }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (calendarCells.length % 7 !== 0) calendarCells.push(null);

  const selectedNepaliDate = nepaliDateForKey(selectedDate);
  const selectedTotals = rows.reduce(
    (totals, student) => {
      if (student.status) totals[student.status] += 1;
      return totals;
    },
    { present: 0, absent: 0, late: 0, leave: 0 },
  );

  const moveMonth = (amount: number) => {
    const next = new NepaliDate(month.year, month.month + amount, 1);
    setMonth({ year: next.getYear(), month: next.getMonth() });
    setSelectedDate(dateKey(next.toJsDate()));
  };

  const chooseDay = (day: number) => {
    setSelectedDate(dateKey(new NepaliDate(month.year, month.month, day).toJsDate()));
  };

  const updateStudentStatus = (studentId: string, value: string | null) => {
    const status = statusOptions.find((option) => option.value === value)?.value;
    if (!status) return;
    setRows((current) => current.map((student) => (
      student.studentId === studentId
        ? { ...student, status }
        : student
    )));
  };

  const makeAttendance = () => {
    if (!canEdit || loadingDaily || rows.length === 0) return;
    setRows((current) => current.map((student) => ({
      ...student,
      status: student.status || 'absent',
    })));
    setAttendanceStarted(true);
  };

  const saveAttendance = async () => {
    if (!classId || !canEdit || !attendanceStarted) return;
    const entries = rows.map(({ studentId, status, remarks }) => ({
      studentId,
      status: (status || 'absent') as AttendanceStatus,
      remarks,
    }));
    if (!entries.length || entries.some((entry) => !entry.studentId)) {
      notifications.show({ title: 'Attendance could not be saved', message: 'The class roster is empty or incomplete. Reload the register and try again.', color: 'red' });
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put<DailyAttendance>(
        `/daily-records/classes/${classId}`,
        {
          date: selectedDate,
          entries,
        },
      );
      setDaily(data);
      setAttendanceStarted(true);
      setRows(data.students.map((student) => ({
        ...student,
        status: student.status,
      })));
      notifications.show({
        title: 'Attendance saved',
        message: `Attendance for ${selectedNepaliDate.format('DD MMMM YYYY', 'np')} has been saved.`,
        color: 'green',
      });
      try {
        setMonthRecords(await fetchMonth());
        setAbsenceRanking(await fetchAbsenceRanking());
      } catch (error: unknown) {
        notifications.show({
          title: 'Attendance saved; monthly view could not refresh',
          message: errorMessage(error),
          color: 'yellow',
        });
      }
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not save attendance',
        message: errorMessage(error),
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">School operations</Text>
          <Title order={2}>Attendance</Title>
        </div>
        <Badge leftSection={<IconCalendarStats size={14} />} variant="light" color="indigo">
          Bikram Sambat calendar
        </Badge>
      </div>

      <Card className="table-card attendance-filter-card" padding="lg" radius="lg" withBorder mb="md">
        <Group justify="space-between" align="end">
          <Select
            label="Class and section"
            placeholder={loadingClasses ? 'Loading classes…' : 'Select a class'}
            value={classId}
            onChange={setClassId}
            data={classes.map((schoolClass) => ({
              value: schoolClass._id,
              label: `${schoolClass.className} - ${schoolClass.section} (${schoolClass.academicYear})`,
            }))}
            searchable
            nothingFoundMessage="No assigned classes"
            style={{ flex: 1, maxWidth: 480 }}
          />
          {selectedClass && (
            <Text size="sm" c="dimmed">
              {selectedClass.className} - {selectedClass.section}
            </Text>
          )}
        </Group>
      </Card>

      {classId && <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md" mb="md">
        <Card className="table-card attendance-summary-card" padding="lg" radius="lg" withBorder>
          <Text size="xs" c="dimmed">ABSENT · {selectedNepaliDate.format('DD MMM YYYY', 'np')}</Text>
          <Title order={4} mt={4}>Absent students ({rows.filter((student) => student.status === 'absent').length})</Title>
          {rows.some((student) => student.status === 'absent') ? (
            <Stack gap="xs" mt="sm">
              {rows.filter((student) => student.status === 'absent').map((student) => <Group key={student.studentId} justify="space-between" wrap="nowrap">
                <Button variant="subtle" size="compact-sm" px={0} onClick={() => setProfileStudentId(student.studentId)}>
                  {student.rollNumber ?? '—'}. {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}{student.nameNepali ? ` · ${student.nameNepali}` : ''}
                </Button>
                <Badge color="red" variant="light">Absent</Badge>
              </Group>)}
            </Stack>
          ) : <Text size="sm" c="dimmed" mt="sm">No absent students for the selected date.</Text>}
        </Card>
        <Card className="table-card attendance-summary-card" padding="lg" radius="lg" withBorder>
          <Text size="xs" c="dimmed">CURRENT NEPALI MONTH</Text>
          <Title order={4} mt={4}>Most absent · Top 5</Title>
          {absenceRanking.length ? <Stack gap="xs" mt="sm">
            {absenceRanking.map((student) => <Group key={student.studentId} justify="space-between" wrap="nowrap">
              <Button variant="subtle" size="compact-sm" px={0} onClick={() => setProfileStudentId(student.studentId)}>
                #{student.rank} · {student.rollNumber ?? '—'}. {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}{student.nameNepali ? ` · ${student.nameNepali}` : ''}
              </Button>
              <Badge color="orange" variant="light">{student.absentDays} days</Badge>
            </Group>)}
          </Stack> : <Text size="sm" c="dimmed" mt="sm">No absences have been recorded this month.</Text>}
        </Card>
      </SimpleGrid>}

      {!loadingClasses && classes.length === 0 && (
        <Alert color="yellow" title="No classes available">
          {canEdit
            ? 'Your regular timetable must assign you to the first period of a class section.'
            : 'There are no classes to display attendance for.'}
        </Alert>
      )}

      {classes.length > 0 && (
        <>
        <SimpleGrid cols={{ base: 1, xl: 2 }} spacing="md">
          <Card className="table-card attendance-panel" padding="lg" radius="lg" withBorder>
            <Group justify="space-between" mb="md">
              <ActionIcon
                variant="light"
                aria-label="Previous Nepali month"
                onClick={() => moveMonth(-1)}
              >
                <IconChevronLeft size={18} />
              </ActionIcon>
              <Stack gap={0} align="center">
                <Title order={4}>{monthStart.format('MMMM YYYY', 'np')}</Title>
                <Text size="xs" c="dimmed">Monthly attendance overview</Text>
              </Stack>
              <ActionIcon
                variant="light"
                aria-label="Next Nepali month"
                onClick={() => moveMonth(1)}
              >
                <IconChevronRight size={18} />
              </ActionIcon>
            </Group>

            <SimpleGrid cols={7} spacing={4} mb="xs">
              {weekDays.map((day) => (
                <Text key={day} size="xs" fw={700} ta="center" c="dimmed">
                  {day}
                </Text>
              ))}
            </SimpleGrid>
            <SimpleGrid cols={7} spacing={4}>
              {calendarCells.map((day, index) => {
                if (day === null) return <Box key={`empty-${index}`} mih={72} />;
                const key = dateKey(new NepaliDate(month.year, month.month, day).toJsDate());
                const summary = summariesByDate.get(key);
                const selected = key === selectedDate;
                return (
                  <Button
                    key={key}
                    variant={selected ? 'filled' : 'light'}
                    color={summary ? 'teal' : 'gray'}
                    onClick={() => chooseDay(day)}
                    styles={{
                      root: { height: 72, padding: 5, justifyContent: 'flex-start' },
                      label: { height: '100%', width: '100%' },
                    }}
                  >
                    <Stack gap={2} align="center" justify="center" h="100%">
                      <Text size="sm" fw={700}>
                        {new NepaliDate(month.year, month.month, day).format('D', 'np')}
                      </Text>
                      {summary && (
                        <Text size="10px" lh={1} ta="center">
                          {summary.present}/{summary.total} उपस्थित
                        </Text>
                      )}
                    </Stack>
                  </Button>
                );
              })}
            </SimpleGrid>
            <Group gap="xs" mt="md">
              <Badge color="teal" variant="light">Marked day</Badge>
              <Text size="xs" c="dimmed">The fraction shows present students / total marked.</Text>
            </Group>
          </Card>

          <Card className="table-card attendance-panel" padding="lg" radius="lg" withBorder>
            <Group justify="space-between" align="flex-start" mb="md">
              <div>
                <Text size="xs" c="dimmed">Daily register</Text>
                <Title order={4}>{selectedNepaliDate.format('ddd, DD MMMM YYYY', 'np')}</Title>
                {daily?.isMarked && daily.markedAt && (
                  <Text size="xs" c="dimmed" mt={4}>
                    Last saved {new Date(daily.markedAt).toLocaleTimeString()}
                  </Text>
                )}
              </div>
              {canEdit ? (
                <Button
                  leftSection={attendanceStarted ? <IconDeviceFloppy size={16} /> : undefined}
                  loading={saving}
                  disabled={loadingDaily || rows.length === 0}
                  onClick={() => attendanceStarted ? void saveAttendance() : makeAttendance()}
                >
                  {attendanceStarted ? 'Save attendance' : 'Make attendance'}
                </Button>
              ) : (
                <Badge color="gray" variant="light">View only</Badge>
              )}
            </Group>

            {canEdit && !attendanceStarted && (
              <Alert color="blue" mb="md">
                Click “Make attendance” to start. All students will begin as absent; switch on each student who is present, then save.
              </Alert>
            )}
            <SimpleGrid cols={{ base: 2, sm: 4 }} mb="md">
              {statusOptions.map((option) => (
                <Card key={option.value} className="attendance-status-card" withBorder padding="sm" radius="md">
                  <Text size="xs" c="dimmed">{option.label}</Text>
                  <Text fw={700} c={statusColor(option.value)}>{selectedTotals[option.value]}</Text>
                </Card>
              ))}
            </SimpleGrid>

            <Table.ScrollContainer minWidth={660}>
              <Table verticalSpacing="sm" highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Roll</Table.Th>
                    <Table.Th>Student</Table.Th>
                    <Table.Th>Attendance</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {!loadingDaily && rows.map((student) => (
                    <Table.Tr key={student.studentId}>
                      <Table.Td>{student.rollNumber ?? '—'}</Table.Td>
                      <Table.Td>
                        <Button variant="subtle" size="compact-sm" px={0} className="attendance-student-name" onClick={() => setProfileStudentId(student.studentId)}>
                          {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}
                        </Button>
                        <Text size="xs" c="dimmed">{student.admissionNumber}</Text>
                      </Table.Td>
                      <Table.Td>
                        {canEdit && attendanceStarted ? (
                          <Switch
                            aria-label={`Mark ${student.firstName} ${student.lastName} present`}
                            checked={student.status === 'present'}
                            onChange={(event) => updateStudentStatus(student.studentId, event.currentTarget.checked ? 'present' : 'absent')}
                            color="teal"
                            label={student.status === 'present' ? 'Present' : student.status === 'late' ? 'Late' : student.status === 'leave' ? 'Leave' : 'Absent'}
                          />
                        ) : (
                          student.status ? (
                            <Badge color={statusColor(student.status)} variant="light">
                              {statusOptions.find((option) => option.value === student.status)?.label}
                            </Badge>
                          ) : <Text size="sm" c="dimmed">Not marked</Text>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                  {loadingDaily && rows.length === 0 && (
                    <Table.Tr><Table.Td colSpan={3}>
                      <Text ta="center" c="dimmed" py="lg">Loading attendance…</Text>
                    </Table.Td></Table.Tr>
                  )}
                  {!loadingDaily && rows.length === 0 && (
                    <Table.Tr><Table.Td colSpan={3}>
                      <Text ta="center" c="dimmed" py="lg">No active students in this class.</Text>
                    </Table.Td></Table.Tr>
                  )}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>
        </SimpleGrid>
        </>
      )}
      <StudentProfileModal studentId={profileStudentId} onClose={() => setProfileStudentId(null)} />
    </div>
  );
}

=======
import { useCallback, useEffect, useMemo, useState } from 'react';
import NepaliDate from 'nepali-date-converter';
import axios from 'axios';
import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Select,
  SimpleGrid,
  Switch,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import {
  IconCalendarStats,
  IconChevronLeft,
  IconChevronRight,
  IconDeviceFloppy,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';
import { StudentProfileModal } from '../components/StudentProfileModal';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';
const teachingRoles = ['teacher', 'eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach'];

interface AttendanceClass {
  _id: string;
  className: string;
  section: string;
  academicYear: string;
}

interface AttendanceStudent {
  studentId: string;
  admissionNumber: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  nameNepali?: string;
  rollNumber?: number;
  status?: AttendanceStatus;
  remarks?: string;
}

interface DailyAttendance {
  dateKey: string;
  isMarked: boolean;
  markedAt?: string;
  students: AttendanceStudent[];
}

interface AttendanceDaySummary {
  dateKey: string;
  total: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
}

interface AbsenceRanking {
  rank: number;
  studentId: string;
  admissionNumber: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  nameNepali?: string;
  rollNumber?: number;
  absentDays: number;
}

interface NepaliMonth {
  year: number;
  month: number;
}

const weekDays = ['आइत', 'सोम', 'मंगल', 'बुध', 'बिही', 'शुक्र', 'शनि'];
const statusOptions: Array<{ value: AttendanceStatus; label: string }> = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'late', label: 'Late' },
  { value: 'leave', label: 'Leave' },
];

function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) return 'An unexpected error occurred.';
  const message: unknown = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string') return message;
  return error.message;
}

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function monthDayCount(year: number, month: number) {
  const firstDay = new NepaliDate(year, month, 1).toJsDate();
  const nextMonth = new NepaliDate(year, month + 1, 1).toJsDate();
  return Math.round((nextMonth.getTime() - firstDay.getTime()) / 86_400_000);
}

function nepaliDateForKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new NepaliDate(new Date(year, month - 1, day, 12));
}

function statusColor(status: AttendanceStatus) {
  switch (status) {
    case 'present': return 'teal';
    case 'absent': return 'red';
    case 'late': return 'orange';
    case 'leave': return 'blue';
  }
}

export function AttendancePage() {
  const { user } = useAuth();
  const canEdit = teachingRoles.includes(user?.role || '');
  const today = new NepaliDate();
  const [classes, setClasses] = useState<AttendanceClass[]>([]);
  const [classId, setClassId] = useState<string | null>(null);
  const [month, setMonth] = useState<NepaliMonth>({
    year: today.getYear(),
    month: today.getMonth(),
  });
  const [selectedDate, setSelectedDate] = useState(dateKey(today.toJsDate()));
  const [daily, setDaily] = useState<DailyAttendance | null>(null);
  const [attendanceStarted, setAttendanceStarted] = useState(false);
  const [rows, setRows] = useState<AttendanceStudent[]>([]);
  const [monthRecords, setMonthRecords] = useState<AttendanceDaySummary[]>([]);
  const [absenceRanking, setAbsenceRanking] = useState<AbsenceRanking[]>([]);
  const [loadedDailyKey, setLoadedDailyKey] = useState('');
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileStudentId, setProfileStudentId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void api.get<AttendanceClass[]>('/daily-records/classes').then(({ data }) => {
      if (!active) return;
      setClasses(data);
      setClassId((current) => current || data[0]?._id || null);
    }).catch((error: unknown) => {
      notifications.show({
        title: 'Could not load attendance classes',
        message: errorMessage(error),
        color: 'red',
      });
    }).finally(() => {
      if (active) setLoadingClasses(false);
    });
    return () => { active = false; };
  }, []);

  const fetchMonth = useCallback(async () => {
    if (!classId) return [];
    const first = new NepaliDate(month.year, month.month, 1);
    const last = new NepaliDate(month.year, month.month, monthDayCount(month.year, month.month));
    const { data } = await api.get<AttendanceDaySummary[]>(
      `/daily-records/classes/${classId}/dates`,
      { params: { from: dateKey(first.toJsDate()), to: dateKey(last.toJsDate()) } },
    );
    return data;
  }, [classId, month]);

  const fetchAbsenceRanking = useCallback(async () => {
    if (!classId) return [];
    const first = new NepaliDate(month.year, month.month, 1);
    const last = new NepaliDate(month.year, month.month, monthDayCount(month.year, month.month));
    const { data } = await api.get<AbsenceRanking[]>(`/daily-records/classes/${classId}/absence-ranking`, {
      params: { from: dateKey(first.toJsDate()), to: dateKey(last.toJsDate()) },
    });
    return data;
  }, [classId, month]);

  useEffect(() => {
    let active = true;
    void fetchMonth().then((records) => {
      if (active) setMonthRecords(records);
    }).catch((error: unknown) => {
      if (active) {
        notifications.show({
          title: 'Could not load monthly attendance',
          message: errorMessage(error),
          color: 'red',
        });
      }
    });
    return () => { active = false; };
  }, [fetchMonth]);

  useEffect(() => {
    let active = true;
    void fetchAbsenceRanking().then((data) => { if (active) setAbsenceRanking(data); }).catch((error: unknown) => {
      if (active) notifications.show({ title: 'Could not load absence ranking', message: errorMessage(error), color: 'red' });
    });
    return () => { active = false; };
  }, [fetchAbsenceRanking]);

  useEffect(() => {
    if (!classId) {
      setAttendanceStarted(false);
      return;
    }
    let active = true;
    const requestKey = `${classId}:${selectedDate}`;
    setAttendanceStarted(false);
    void api.get<DailyAttendance>(`/daily-records/classes/${classId}`, {
      params: { date: selectedDate },
    }).then(({ data }) => {
      if (!active) return;
      setDaily(data);
      setAttendanceStarted(data.isMarked);
      setRows(data.students.map((student) => ({
        ...student,
        status: student.status,
      })));
    }).catch((error: unknown) => {
      if (!active) return;
      notifications.show({
        title: 'Could not load daily attendance',
        message: errorMessage(error),
        color: 'red',
      });
      setDaily(null);
      setAttendanceStarted(false);
      setRows([]);
    }).finally(() => {
      if (active) setLoadedDailyKey(requestKey);
    });
    return () => { active = false; };
  }, [canEdit, classId, selectedDate]);

  const dailyRequestKey = `${classId || ''}:${selectedDate}`;
  const loadingDaily = Boolean(classId && loadedDailyKey !== dailyRequestKey);
  const selectedClass = classes.find((schoolClass) => schoolClass._id === classId);
  const summariesByDate = useMemo(
    () => new Map(monthRecords.map((record) => [record.dateKey, record])),
    [monthRecords],
  );
  const monthStart = new NepaliDate(month.year, month.month, 1);
  const daysInMonth = monthDayCount(month.year, month.month);
  const calendarCells = [
    ...Array.from({ length: monthStart.getDay() }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (calendarCells.length % 7 !== 0) calendarCells.push(null);

  const selectedNepaliDate = nepaliDateForKey(selectedDate);
  const selectedTotals = rows.reduce(
    (totals, student) => {
      if (student.status) totals[student.status] += 1;
      return totals;
    },
    { present: 0, absent: 0, late: 0, leave: 0 },
  );

  const moveMonth = (amount: number) => {
    const next = new NepaliDate(month.year, month.month + amount, 1);
    setMonth({ year: next.getYear(), month: next.getMonth() });
    setSelectedDate(dateKey(next.toJsDate()));
  };

  const chooseDay = (day: number) => {
    setSelectedDate(dateKey(new NepaliDate(month.year, month.month, day).toJsDate()));
  };

  const updateStudentStatus = (studentId: string, value: string | null) => {
    const status = statusOptions.find((option) => option.value === value)?.value;
    if (!status) return;
    setRows((current) => current.map((student) => (
      student.studentId === studentId
        ? { ...student, status }
        : student
    )));
  };

  const makeAttendance = () => {
    if (!canEdit || loadingDaily || rows.length === 0) return;
    setRows((current) => current.map((student) => ({
      ...student,
      status: student.status || 'absent',
    })));
    setAttendanceStarted(true);
  };

  const saveAttendance = async () => {
    if (!classId || !canEdit || !attendanceStarted) return;
    const entries = rows.map(({ studentId, status, remarks }) => ({
      studentId,
      status: (status || 'absent') as AttendanceStatus,
      remarks,
    }));
    if (!entries.length || entries.some((entry) => !entry.studentId)) {
      notifications.show({ title: 'Attendance could not be saved', message: 'The class roster is empty or incomplete. Reload the register and try again.', color: 'red' });
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put<DailyAttendance>(
        `/daily-records/classes/${classId}`,
        {
          date: selectedDate,
          entries,
        },
      );
      setDaily(data);
      setAttendanceStarted(true);
      setRows(data.students.map((student) => ({
        ...student,
        status: student.status,
      })));
      notifications.show({
        title: 'Attendance saved',
        message: `Attendance for ${selectedNepaliDate.format('DD MMMM YYYY', 'np')} has been saved.`,
        color: 'green',
      });
      try {
        setMonthRecords(await fetchMonth());
        setAbsenceRanking(await fetchAbsenceRanking());
      } catch (error: unknown) {
        notifications.show({
          title: 'Attendance saved; monthly view could not refresh',
          message: errorMessage(error),
          color: 'yellow',
        });
      }
    } catch (error: unknown) {
      notifications.show({
        title: 'Could not save attendance',
        message: errorMessage(error),
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">School operations</Text>
          <Title order={2}>Attendance</Title>
        </div>
        <Badge leftSection={<IconCalendarStats size={14} />} variant="light" color="indigo">
          Bikram Sambat calendar
        </Badge>
      </div>

      <Card className="table-card attendance-filter-card" padding="lg" radius="lg" withBorder mb="md">
        <Group justify="space-between" align="end">
          <Select
            label="Class and section"
            placeholder={loadingClasses ? 'Loading classes…' : 'Select a class'}
            value={classId}
            onChange={setClassId}
            data={classes.map((schoolClass) => ({
              value: schoolClass._id,
              label: `${schoolClass.className} - ${schoolClass.section} (${schoolClass.academicYear})`,
            }))}
            searchable
            nothingFoundMessage="No assigned classes"
            style={{ flex: 1, maxWidth: 480 }}
          />
          {selectedClass && (
            <Text size="sm" c="dimmed">
              {selectedClass.className} - {selectedClass.section}
            </Text>
          )}
        </Group>
      </Card>

      {classId && <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md" mb="md">
        <Card className="table-card attendance-summary-card" padding="lg" radius="lg" withBorder>
          <Text size="xs" c="dimmed">ABSENT · {selectedNepaliDate.format('DD MMM YYYY', 'np')}</Text>
          <Title order={4} mt={4}>Absent students ({rows.filter((student) => student.status === 'absent').length})</Title>
          {rows.some((student) => student.status === 'absent') ? (
            <Stack gap="xs" mt="sm">
              {rows.filter((student) => student.status === 'absent').map((student) => <Group key={student.studentId} justify="space-between" wrap="nowrap">
                <Button variant="subtle" size="compact-sm" px={0} onClick={() => setProfileStudentId(student.studentId)}>
                  {student.rollNumber ?? '—'}. {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}{student.nameNepali ? ` · ${student.nameNepali}` : ''}
                </Button>
                <Badge color="red" variant="light">Absent</Badge>
              </Group>)}
            </Stack>
          ) : <Text size="sm" c="dimmed" mt="sm">No absent students for the selected date.</Text>}
        </Card>
        <Card className="table-card attendance-summary-card" padding="lg" radius="lg" withBorder>
          <Text size="xs" c="dimmed">CURRENT NEPALI MONTH</Text>
          <Title order={4} mt={4}>Most absent · Top 5</Title>
          {absenceRanking.length ? <Stack gap="xs" mt="sm">
            {absenceRanking.map((student) => <Group key={student.studentId} justify="space-between" wrap="nowrap">
              <Button variant="subtle" size="compact-sm" px={0} onClick={() => setProfileStudentId(student.studentId)}>
                #{student.rank} · {student.rollNumber ?? '—'}. {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}{student.nameNepali ? ` · ${student.nameNepali}` : ''}
              </Button>
              <Badge color="orange" variant="light">{student.absentDays} days</Badge>
            </Group>)}
          </Stack> : <Text size="sm" c="dimmed" mt="sm">No absences have been recorded this month.</Text>}
        </Card>
      </SimpleGrid>}

      {!loadingClasses && classes.length === 0 && (
        <Alert color="yellow" title="No classes available">
          {canEdit
            ? 'Your regular timetable must assign you to the first period of a class section.'
            : 'There are no classes to display attendance for.'}
        </Alert>
      )}

      {classes.length > 0 && (
        <>
        <SimpleGrid cols={{ base: 1, xl: 2 }} spacing="md">
          <Card className="table-card attendance-panel" padding="lg" radius="lg" withBorder>
            <Group justify="space-between" mb="md">
              <ActionIcon
                variant="light"
                aria-label="Previous Nepali month"
                onClick={() => moveMonth(-1)}
              >
                <IconChevronLeft size={18} />
              </ActionIcon>
              <Stack gap={0} align="center">
                <Title order={4}>{monthStart.format('MMMM YYYY', 'np')}</Title>
                <Text size="xs" c="dimmed">Monthly attendance overview</Text>
              </Stack>
              <ActionIcon
                variant="light"
                aria-label="Next Nepali month"
                onClick={() => moveMonth(1)}
              >
                <IconChevronRight size={18} />
              </ActionIcon>
            </Group>

            <SimpleGrid cols={7} spacing={4} mb="xs">
              {weekDays.map((day) => (
                <Text key={day} size="xs" fw={700} ta="center" c="dimmed">
                  {day}
                </Text>
              ))}
            </SimpleGrid>
            <SimpleGrid cols={7} spacing={4}>
              {calendarCells.map((day, index) => {
                if (day === null) return <Box key={`empty-${index}`} mih={72} />;
                const key = dateKey(new NepaliDate(month.year, month.month, day).toJsDate());
                const summary = summariesByDate.get(key);
                const selected = key === selectedDate;
                return (
                  <Button
                    key={key}
                    variant={selected ? 'filled' : 'light'}
                    color={summary ? 'teal' : 'gray'}
                    onClick={() => chooseDay(day)}
                    styles={{
                      root: { height: 72, padding: 5, justifyContent: 'flex-start' },
                      label: { height: '100%', width: '100%' },
                    }}
                  >
                    <Stack gap={2} align="center" justify="center" h="100%">
                      <Text size="sm" fw={700}>
                        {new NepaliDate(month.year, month.month, day).format('D', 'np')}
                      </Text>
                      {summary && (
                        <Text size="10px" lh={1} ta="center">
                          {summary.present}/{summary.total} उपस्थित
                        </Text>
                      )}
                    </Stack>
                  </Button>
                );
              })}
            </SimpleGrid>
            <Group gap="xs" mt="md">
              <Badge color="teal" variant="light">Marked day</Badge>
              <Text size="xs" c="dimmed">The fraction shows present students / total marked.</Text>
            </Group>
          </Card>

          <Card className="table-card attendance-panel" padding="lg" radius="lg" withBorder>
            <Group justify="space-between" align="flex-start" mb="md">
              <div>
                <Text size="xs" c="dimmed">Daily register</Text>
                <Title order={4}>{selectedNepaliDate.format('ddd, DD MMMM YYYY', 'np')}</Title>
                {daily?.isMarked && daily.markedAt && (
                  <Text size="xs" c="dimmed" mt={4}>
                    Last saved {new Date(daily.markedAt).toLocaleTimeString()}
                  </Text>
                )}
              </div>
              {canEdit ? (
                <Button
                  leftSection={attendanceStarted ? <IconDeviceFloppy size={16} /> : undefined}
                  loading={saving}
                  disabled={loadingDaily || rows.length === 0}
                  onClick={() => attendanceStarted ? void saveAttendance() : makeAttendance()}
                >
                  {attendanceStarted ? 'Save attendance' : 'Make attendance'}
                </Button>
              ) : (
                <Badge color="gray" variant="light">View only</Badge>
              )}
            </Group>

            {canEdit && !attendanceStarted && (
              <Alert color="blue" mb="md">
                Click “Make attendance” to start. All students will begin as absent; switch on each student who is present, then save.
              </Alert>
            )}
            <SimpleGrid cols={{ base: 2, sm: 4 }} mb="md">
              {statusOptions.map((option) => (
                <Card key={option.value} className="attendance-status-card" withBorder padding="sm" radius="md">
                  <Text size="xs" c="dimmed">{option.label}</Text>
                  <Text fw={700} c={statusColor(option.value)}>{selectedTotals[option.value]}</Text>
                </Card>
              ))}
            </SimpleGrid>

            <Table.ScrollContainer minWidth={660}>
              <Table verticalSpacing="sm" highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Roll</Table.Th>
                    <Table.Th>Student</Table.Th>
                    <Table.Th>Attendance</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {!loadingDaily && rows.map((student) => (
                    <Table.Tr key={student.studentId}>
                      <Table.Td>{student.rollNumber ?? '—'}</Table.Td>
                      <Table.Td>
                        <Button variant="subtle" size="compact-sm" px={0} className="attendance-student-name" onClick={() => setProfileStudentId(student.studentId)}>
                          {[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}
                        </Button>
                        <Text size="xs" c="dimmed">{student.admissionNumber}</Text>
                      </Table.Td>
                      <Table.Td>
                        {canEdit && attendanceStarted ? (
                          <Switch
                            aria-label={`Mark ${student.firstName} ${student.lastName} present`}
                            checked={student.status === 'present'}
                            onChange={(event) => updateStudentStatus(student.studentId, event.currentTarget.checked ? 'present' : 'absent')}
                            color="teal"
                            label={student.status === 'present' ? 'Present' : student.status === 'late' ? 'Late' : student.status === 'leave' ? 'Leave' : 'Absent'}
                          />
                        ) : (
                          student.status ? (
                            <Badge color={statusColor(student.status)} variant="light">
                              {statusOptions.find((option) => option.value === student.status)?.label}
                            </Badge>
                          ) : <Text size="sm" c="dimmed">Not marked</Text>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                  {loadingDaily && rows.length === 0 && (
                    <Table.Tr><Table.Td colSpan={3}>
                      <Text ta="center" c="dimmed" py="lg">Loading attendance…</Text>
                    </Table.Td></Table.Tr>
                  )}
                  {!loadingDaily && rows.length === 0 && (
                    <Table.Tr><Table.Td colSpan={3}>
                      <Text ta="center" c="dimmed" py="lg">No active students in this class.</Text>
                    </Table.Td></Table.Tr>
                  )}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>
        </SimpleGrid>
        </>
      )}
      <StudentProfileModal studentId={profileStudentId} onClose={() => setProfileStudentId(null)} />
    </div>
  );
}
>>>>>>> ef0744f (feat: expand school operations workflows)
