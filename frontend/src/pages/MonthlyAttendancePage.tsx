import { useEffect, useMemo, useState } from 'react';
import NepaliDate from 'nepali-date-converter';
import axios from 'axios';
<<<<<<< HEAD
import { ActionIcon, Badge, Button, Card, Group, Select, SimpleGrid, Table, Text, Title } from '@mantine/core';
=======
import { ActionIcon, Badge, Card, Group, Select, SimpleGrid, Table, Text, Title } from '@mantine/core';
>>>>>>> ef0744f (feat: expand school operations workflows)
import { IconCalendarStats, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
<<<<<<< HEAD
import { StudentProfileModal } from '../components/StudentProfileModal';
=======
>>>>>>> ef0744f (feat: expand school operations workflows)

type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

interface AttendanceClass {
  _id: string;
  className: string;
  section: string;
  academicYear: string;
}

interface AnalyticsStudent {
  studentId: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  nameNepali?: string;
  rollNumber?: number;
  statuses: Record<string, AttendanceStatus>;
  monthPresent: number;
  monthAbsent: number;
  monthAverage: number;
  yearPresent: number;
  yearAbsent: number;
  yearAverage: number;
}

interface AttendanceAnalytics {
  days: Array<{ dateKey: string; present: number; absent: number; total: number }>;
  students: AnalyticsStudent[];
}

interface DailyAttendance {
  students: Array<{ status?: AttendanceStatus }>;
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function nepaliDateForKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new NepaliDate(new Date(year, month - 1, day, 12));
}

function monthDayCount(year: number, month: number) {
  const start = new NepaliDate(year, month, 1).toJsDate();
  const next = new NepaliDate(year, month + 1, 1).toJsDate();
  return Math.round((next.getTime() - start.getTime()) / 86_400_000);
}

function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) return 'An unexpected error occurred.';
  const message: unknown = error.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : typeof message === 'string' ? message : error.message;
}

export function MonthlyAttendancePage() {
  const today = new NepaliDate();
  const [classes, setClasses] = useState<AttendanceClass[]>([]);
  const [classId, setClassId] = useState<string | null>(null);
  const [year, setYear] = useState(today.getYear());
  const [month, setMonth] = useState(today.getMonth());
  const [analytics, setAnalytics] = useState<AttendanceAnalytics>({ days: [], students: [] });
  const [todayStats, setTodayStats] = useState({ present: 0, absent: 0, total: 0 });
<<<<<<< HEAD
  const [profileStudentId, setProfileStudentId] = useState<string | null>(null);
=======
>>>>>>> ef0744f (feat: expand school operations workflows)

  useEffect(() => {
    let active = true;
    void api.get<AttendanceClass[]>('/daily-records/classes').then(({ data }) => {
      if (active) {
        setClasses(data);
        setClassId((current) => current || data[0]?._id || null);
      }
    }).catch((error: unknown) => notifications.show({ title: 'Could not load classes', message: errorMessage(error), color: 'red' }));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!classId) {
      setAnalytics({ days: [], students: [] });
      setTodayStats({ present: 0, absent: 0, total: 0 });
      return;
    }
    let active = true;
    const first = new NepaliDate(year, month, 1);
    const last = new NepaliDate(year, month, monthDayCount(year, month));
    const yearFirst = new NepaliDate(year, 0, 1);
    void api.get<AttendanceAnalytics>(`/daily-records/classes/${classId}/analytics`, {
      params: { from: dateKey(first.toJsDate()), to: dateKey(last.toJsDate()), yearFrom: dateKey(yearFirst.toJsDate()) },
    }).then(({ data }) => { if (active) setAnalytics(data); }).catch((error: unknown) => {
      if (active) notifications.show({ title: 'Could not load monthly analytics', message: errorMessage(error), color: 'red' });
    });
    void api.get<DailyAttendance>(`/daily-records/classes/${classId}`, { params: { date: dateKey(today.toJsDate()) } })
      .then(({ data }) => {
        if (!active) return;
        const marked = data.students.filter((student) => student.status);
        setTodayStats({
          present: marked.filter((student) => student.status === 'present' || student.status === 'late').length,
          absent: marked.filter((student) => student.status === 'absent').length,
          total: marked.length,
        });
      }).catch(() => { if (active) setTodayStats({ present: 0, absent: 0, total: 0 }); });
    return () => { active = false; };
  }, [classId, year, month]);

  const monthStart = new NepaliDate(year, month, 1);
  const dateKeys = useMemo(() => Array.from({ length: monthDayCount(year, month) }, (_, index) => (
    dateKey(new NepaliDate(year, month, index + 1).toJsDate())
  )), [year, month]);
  const totals = analytics.days.reduce((sum, day) => ({
    present: sum.present + day.present,
    absent: sum.absent + day.absent,
  }), { present: 0, absent: 0 });
  const monthlyAverage = totals.present + totals.absent
    ? Number((totals.present / (totals.present + totals.absent) * 100).toFixed(2))
    : 0;
  const yearPresent = analytics.students.reduce((sum, student) => sum + student.yearPresent, 0);
  const yearAbsent = analytics.students.reduce((sum, student) => sum + student.yearAbsent, 0);
  const chartData = analytics.days.map((day) => ({
    date: nepaliDateForKey(day.dateKey).format('D', 'np'),
    present: day.present,
    absent: day.absent,
  }));

  const moveMonth = (amount: number) => {
    const next = new NepaliDate(year, month + amount, 1);
    setYear(next.getYear());
    setMonth(next.getMonth());
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">School operations</Text><Title order={2}>Monthly attendance</Title></div>
        <Badge leftSection={<IconCalendarStats size={14} />} variant="light" color="indigo">Bikram Sambat calendar</Badge>
      </div>

      <Card className="table-card attendance-filter-card" padding="lg" radius="lg" withBorder mb="md">
        <Group justify="space-between" align="end" wrap="wrap">
          <Select
            label="Class and section"
            placeholder="Select a class"
            value={classId}
            onChange={setClassId}
            data={classes.map((schoolClass) => ({ value: schoolClass._id, label: `${schoolClass.className} - ${schoolClass.section} (${schoolClass.academicYear})` }))}
            searchable
            nothingFoundMessage="No assigned classes"
            style={{ flex: 1, maxWidth: 480 }}
          />
          <Group gap="sm">
            <ActionIcon variant="light" aria-label="Previous Nepali month" onClick={() => moveMonth(-1)}><IconChevronLeft size={18} /></ActionIcon>
            <div className="monthly-attendance-period"><Text fw={700}>{monthStart.format('MMMM YYYY', 'np')}</Text><Text size="xs" c="dimmed">Year to date · BS {year}</Text></div>
            <ActionIcon variant="light" aria-label="Next Nepali month" onClick={() => moveMonth(1)}><IconChevronRight size={18} /></ActionIcon>
          </Group>
        </Group>
      </Card>

      {classId && <>
        <SimpleGrid cols={{ base: 2, sm: 5 }} mb="md">
          <Card className="attendance-status-card" withBorder padding="sm" radius="md"><Text size="xs" c="dimmed">Month present</Text><Text fw={700} c="teal">{totals.present}</Text></Card>
          <Card className="attendance-status-card" withBorder padding="sm" radius="md"><Text size="xs" c="dimmed">Month absent</Text><Text fw={700} c="red">{totals.absent}</Text></Card>
          <Card className="attendance-status-card" withBorder padding="sm" radius="md"><Text size="xs" c="dimmed">Month average</Text><Text fw={700} c="indigo">{monthlyAverage.toFixed(2)}%</Text></Card>
          <Card className="attendance-status-card" withBorder padding="sm" radius="md"><Text size="xs" c="dimmed">Year present</Text><Text fw={700} c="teal">{yearPresent}</Text></Card>
          <Card className="attendance-status-card" withBorder padding="sm" radius="md"><Text size="xs" c="dimmed">Year absent</Text><Text fw={700} c="red">{yearAbsent}</Text></Card>
        </SimpleGrid>

        <Card className="table-card attendance-panel attendance-matrix-panel" padding="lg" radius="lg" withBorder>
          <Group justify="space-between" mb="md"><div><Text size="xs" c="dimmed">STUDENT ATTENDANCE MATRIX</Text><Title order={4}>{monthStart.format('MMMM YYYY', 'np')}</Title></div><Badge color="indigo" variant="light">Average to two decimal places</Badge></Group>
          <div className="attendance-matrix-scroll">
            <Table className="attendance-matrix-table" highlightOnHover withTableBorder>
              <Table.Thead><Table.Tr>
                <Table.Th className="attendance-sticky-col attendance-sticky-roll">Roll</Table.Th>
                <Table.Th className="attendance-sticky-col attendance-sticky-name">Student</Table.Th>
                {dateKeys.map((key) => <Table.Th key={key} className="attendance-date-heading">{nepaliDateForKey(key).format('D', 'np')}</Table.Th>)}
                <Table.Th>Month P</Table.Th><Table.Th>Month A</Table.Th><Table.Th>Month Avg.</Table.Th><Table.Th>Year P</Table.Th><Table.Th>Year A</Table.Th><Table.Th>Year Avg.</Table.Th>
              </Table.Tr></Table.Thead>
              <Table.Tbody>
                {analytics.students.map((student) => <Table.Tr key={student.studentId}>
                  <Table.Td className="attendance-sticky-col attendance-sticky-roll">{student.rollNumber ?? '—'}</Table.Td>
<<<<<<< HEAD
                  <Table.Td className="attendance-sticky-col attendance-sticky-name"><Button variant="subtle" size="compact-sm" px={0} className="attendance-student-name" onClick={() => setProfileStudentId(student.studentId)}>{[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}</Button>{student.nameNepali && <Text size="xs" c="dimmed" className="attendance-student-name">{student.nameNepali}</Text>}</Table.Td>
=======
                  <Table.Td className="attendance-sticky-col attendance-sticky-name"><Text size="sm" fw={600} className="attendance-student-name">{[student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')}</Text>{student.nameNepali && <Text size="xs" c="dimmed" className="attendance-student-name">{student.nameNepali}</Text>}</Table.Td>
>>>>>>> ef0744f (feat: expand school operations workflows)
                  {dateKeys.map((key) => {
                    const status = student.statuses[key];
                    const mark = status === 'present' || status === 'late' ? 'P' : status === 'absent' ? 'A' : status === 'leave' ? 'L' : '·';
                    return <Table.Td key={key} className={`attendance-mark attendance-mark-${status || 'none'}`}>{mark}</Table.Td>;
                  })}
                  <Table.Td>{student.monthPresent}</Table.Td><Table.Td>{student.monthAbsent}</Table.Td><Table.Td>{student.monthAverage.toFixed(2)}%</Table.Td><Table.Td>{student.yearPresent}</Table.Td><Table.Td>{student.yearAbsent}</Table.Td><Table.Td>{student.yearAverage.toFixed(2)}%</Table.Td>
                </Table.Tr>)}
                {!analytics.students.length && <Table.Tr><Table.Td colSpan={dateKeys.length + 8}><Text ta="center" c="dimmed" py="lg">No student attendance analytics available.</Text></Table.Td></Table.Tr>}
              </Table.Tbody>
            </Table>
          </div>
          <Group gap="md" mt="sm"><Text size="xs" c="dimmed"><b className="attendance-legend-present">P</b> Present (late included)</Text><Text size="xs" c="dimmed"><b className="attendance-legend-absent">A</b> Absent</Text><Text size="xs" c="dimmed"><b className="attendance-legend-leave">L</b> Leave</Text><Text size="xs" c="dimmed">· Not marked</Text></Group>
        </Card>

        <SimpleGrid cols={{ base: 1, xl: 2 }} spacing="md" mt="md">
          <Card className="table-card attendance-panel" padding="lg" radius="lg" withBorder>
            <Text size="xs" c="dimmed">TODAY · {today.format('DD MMM YYYY', 'np')}</Text><Title order={4} mt={4}>Today’s attendance</Title>
            <SimpleGrid cols={2} mt="md"><Card className="attendance-status-card" withBorder padding="md" radius="md"><Text size="sm" c="dimmed">Present</Text><Title order={3} c="teal">{todayStats.present}</Title></Card><Card className="attendance-status-card" withBorder padding="md" radius="md"><Text size="sm" c="dimmed">Absent</Text><Title order={3} c="red">{todayStats.absent}</Title></Card></SimpleGrid>
            {!todayStats.total && <Text size="xs" c="dimmed" mt="sm">No attendance has been saved for today.</Text>}
          </Card>
          <Card className="table-card attendance-panel" padding="lg" radius="lg" withBorder>
            <Text size="xs" c="dimmed">DAILY TREND</Text><Title order={4} mt={4} mb="md">Present and absent by day</Title>
            <div className="attendance-chart">{chartData.length ? <ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(120,132,184,.2)" /><XAxis dataKey="date" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Line type="monotone" dataKey="present" name="Present" stroke="#159a87" strokeWidth={2.5} dot={{ r: 3 }} /><Line type="monotone" dataKey="absent" name="Absent" stroke="#df5d67" strokeWidth={2.5} dot={{ r: 3 }} /></LineChart></ResponsiveContainer> : <Text c="dimmed" size="sm">No marked days in this month yet.</Text>}</div>
          </Card>
        </SimpleGrid>
      </>}
<<<<<<< HEAD
      <StudentProfileModal studentId={profileStudentId} onClose={() => setProfileStudentId(null)} />
    </div>
  );
}

=======
    </div>
  );
}
>>>>>>> ef0744f (feat: expand school operations workflows)
