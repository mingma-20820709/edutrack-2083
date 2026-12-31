import { useEffect, useMemo, useState } from 'react';
import { Badge, Card, Grid, Group, RingProgress, SimpleGrid, Stack, Text, ThemeIcon, Title, Skeleton, SegmentedControl } from '@mantine/core';
import { IconSchool, IconUsers, IconActivity, IconCalendarStats, IconChartBar, IconWallet, IconBolt, IconCalendarEvent, IconClock, IconBook } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import api from '../lib/api';
import type { PaginatedResponse, Student, User } from '../types';
import { useAuth } from '../lib/useAuth';
import { formatNepaliDate } from '../lib/calendarDates';

type DashboardEvent = { _id: string; name: string; type?: string; scope?: string; scheduledAt: string; status?: string; classRange?: string };
type FeeCharge = { _id: string; amount: number; paidAmount: number; createdAt?: string; updatedAt?: string; status?: string };
type AttendanceDay = { dateKey: string; total: number; present: number; absent: number; late?: number; leave?: number };
type AttendanceClass = { _id: string };
type Activity = { id: string; title: string; detail: string; at: string; tone: string };

const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;
const monthLabel = (date: Date) => formatNepaliDate(new Date(date.getFullYear(), date.getMonth(), 15)).split(' ').slice(1,3).join(' ');
const money = (value: number) => `रु ${Math.round(value).toLocaleString('en-IN')}`;

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [studentCount, setStudentCount] = useState(0);
  const [activeStudents, setActiveStudents] = useState(0);
  const [teacherCount, setTeacherCount] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [fees, setFees] = useState<FeeCharge[]>([]);
  const [attendance, setAttendance] = useState<AttendanceDay[]>([]);
  const [events, setEvents] = useState<DashboardEvent[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [studentHistory, setStudentHistory] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('6');
  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';

  useEffect(() => {
    let mounted = true;
    const today = new Date();
    const from = new Date(today.getFullYear(), today.getMonth(), 1);
    const to = new Date(today.getFullYear(), today.getMonth()+1, 0);
    const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const studentsRequest = isTeacher
      ? api.get<{ data: Student[]; total: number }>('/students/my-class')
      : api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 1 } });
    const activeRequest = isTeacher ? studentsRequest : api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 1, status: 'active' } });
    const teacherRequest = isAdmin ? api.get<PaginatedResponse<User>>('/users', { params: { page: 1, limit: 1, role: 'teacher' } }).catch(() => null) : Promise.resolve(null);
    const feeRequest = isAdmin ? api.get<FeeCharge[]>('/fees').catch(() => ({ data: [] as FeeCharge[] })) : Promise.resolve({ data: [] as FeeCharge[] });
    const recentRequest = isAdmin ? api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'desc' } }).catch(() => null) : Promise.resolve(null);

    Promise.all([
      studentsRequest, activeRequest, teacherRequest, feeRequest,
      api.get<DashboardEvent[]>('/events').catch(() => ({ data: [] as DashboardEvent[] })),
      api.get<AttendanceClass[]>('/daily-records/classes').catch(() => ({ data: [] as AttendanceClass[] })),
      recentRequest,
    ]).then(async ([students, active, teachers, feeResponse, eventResponse, classResponse, recentStudents]) => {
      if (!mounted) return;
      if (isTeacher) {
        const roster = (students as { data: Student[]; total: number }).data ?? [];
        setStudentCount((students as { total: number }).total ?? roster.length);
        setActiveStudents(roster.length);
      } else {
        setStudentCount((students as PaginatedResponse<Student>).data.pagination.total);
        setActiveStudents((active as PaginatedResponse<Student>).data.pagination.total);
      }
      setTeacherCount(teachers?.data.pagination.total ?? 0);
      setFees(feeResponse.data);
      setStudentHistory(recentStudents?.data.data ?? []);
      setRevenue(feeResponse.data.reduce((sum, fee) => sum + (Number(fee.paidAmount) || 0), 0));
      const now = new Date();
      setEvents(eventResponse.data.filter((event) => event.scheduledAt && new Date(event.scheduledAt) >= new Date(now.getFullYear(), now.getMonth(), now.getDate()))
        .sort((x, y) => new Date(x.scheduledAt).getTime() - new Date(y.scheduledAt).getTime()).slice(0, 4));
      const attendanceRows = await Promise.all(classResponse.data.slice(0, 80).map(async (schoolClass) => {
        try {
          const response = await api.get<AttendanceDay[]>(`/daily-records/classes/${schoolClass._id}/dates`, { params: { from: dateKey(from), to: dateKey(to) } });
          return response.data;
        } catch { return []; }
      }));
      if (!mounted) return;
      setAttendance(attendanceRows.flat());
      const activityRows: Activity[] = [];
      (recentStudents?.data.data ?? []).slice(0, 4).forEach((student) => {
        const createdAt = (student as Student & { createdAt?: string }).createdAt;
        if (createdAt) activityRows.push({ id: `student-${student._id}`, title: 'New student enrolled', detail: `${student.firstName} ${student.lastName}`, at: createdAt, tone: 'green' });
      });
      feeResponse.data.slice().sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()).slice(0, 3).forEach((fee) => {
        const at = fee.updatedAt || fee.createdAt;
        if (at && fee.paidAmount > 0) activityRows.push({ id: `fee-${fee._id}`, title: 'Fee payment recorded', detail: money(fee.paidAmount), at, tone: 'orange' });
      });
      setActivities(activityRows.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 5));
    }).catch(() => undefined).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [isAdmin, isTeacher]);

  const activeRate = studentCount ? Math.min(100,Math.round(activeStudents/studentCount*100)) : 0;
  const totalPresent = attendance.reduce((sum,row)=>sum+row.present+(row.late||0),0);
  const totalAbsent = attendance.reduce((sum,row)=>sum+row.absent,0);
  const totalLeave = attendance.reduce((sum,row)=>sum+(row.leave||0),0);
  const attendanceRate = totalPresent+totalAbsent ? Math.round(totalPresent/(totalPresent+totalAbsent)*100) : 0;
  const quizEventCount = events.filter((event) => (event.type || '').toLowerCase().includes('quiz')).length;
  const greeting = useMemo(()=>{const hour=new Date().getHours();return hour<12?'Good Morning':hour<17?'Good Afternoon':'Good Evening';},[]);
  const twelveMonths = useMemo(()=>Array.from({length:12},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-11+i);return d;}),[]);
  const visibleMonths = twelveMonths.slice(-Number(period));
  const feeChart = visibleMonths.map((date)=>({month:monthLabel(date),collected:fees.filter(f=>monthKey(new Date(f.updatedAt||f.createdAt||0))===monthKey(date)).reduce((s,f)=>s+(Number(f.paidAmount)||0),0)}));
  const studentChart = visibleMonths.map((date)=>({month:monthLabel(date),enrolled:studentHistory.filter(student=>{const admitted=student.admissionDate || (student as Student & {createdAt?:string}).createdAt;return admitted && monthKey(new Date(admitted))===monthKey(date);}).length, present:attendance.filter(a=>a.dateKey.startsWith(monthKey(date))).reduce((s,a)=>s+a.present+(a.late||0),0), absent:attendance.filter(a=>a.dateKey.startsWith(monthKey(date))).reduce((s,a)=>s+a.absent,0)}));
  const cards = [
    {label:isTeacher?'My Class Students':'Total Students',value:studentCount,delta:isTeacher?'Students in your assigned section':`${activeRate}% active enrollment`,icon:IconUsers,tone:'blue'},
    ...(isAdmin ? [{label:'Total Teachers',value:teacherCount,delta:'Teacher accounts',icon:IconSchool,tone:'green'}] : []),
    {label:'Attendance This Month',value:totalPresent,delta:'Present and late entries',icon:IconCalendarStats,tone:'violet'},
    {label:'Upcoming Quiz Events',value:quizEventCount,delta:'Scheduled quiz activities',icon:IconCalendarEvent,tone:'orange'},
  ];
  const quickActions = [
    { label: 'Create Quiz', description: 'Open quiz and event hub', icon: IconBolt, path: '/quiz', tone: 'blue' },
    { label: isTeacher ? 'My Class Students' : 'Manage Students', description: isTeacher ? 'View your assigned class section' : 'Open student records', icon: IconUsers, path: isTeacher ? '/my-class-students' : '/students', tone: 'green' },
    { label: 'View Timetable', description: 'Open your school timetable', icon: IconCalendarStats, path: isTeacher ? '/my-timetable' : '/master-timetable', tone: 'violet' },
    { label: 'Attendance', description: 'View daily and monthly records', icon: IconActivity, path: '/attendance', tone: 'orange' },
    { label: 'Independent GK', description: 'Browse published global questions', icon: IconBook, path: '/gk-bank', tone: 'blue' },
  ];

  return <div className="page dashboard-page dashboard-reference-page">
    <section className="dashboard-welcome">
      <div className="dashboard-welcome-content">
        <Badge className="dashboard-welcome-badge" variant="light" leftSection={<IconCalendarStats size={13}/>}>{formatNepaliDate(new Date())} (B.S.)</Badge>
        <Title order={1}>Welcome back, {user?.displayName || user?.username || 'there'}!</Title>
        <Text className="dashboard-welcome-subtitle">{greeting}, {formatNepaliDate(new Date())} (B.S.)</Text>
        <Text className="dashboard-welcome-caption">Education for a brighter future</Text>
      </div>
      <div className="dashboard-welcome-landscape" aria-hidden="true">
        <div className="dashboard-sun"/>
        <div className="dashboard-mountain mountain-back"/>
        <div className="dashboard-mountain mountain-front"/>
        <div className="dashboard-stupa"><span/></div>
      </div>
    </section>

    <SimpleGrid cols={{base:1,xs:2,xl:4}} spacing="md" className="dashboard-metrics">
      {cards.map((card)=><Card key={card.label} className={`dashboard-stat-card dashboard-stat-${card.tone}`} radius="lg" withBorder>
        <Group justify="space-between" align="center" wrap="nowrap">
          <div style={{minWidth:0}}>
            <Text className="dashboard-stat-label">{card.label}</Text>
            <Title order={2} className="dashboard-stat-value">{loading?'—':typeof card.value==='number'?card.value.toLocaleString():card.value}</Title>
            <Text className="dashboard-stat-note">{card.delta}</Text>
          </div>
          <ThemeIcon className="dashboard-stat-icon" size={58} radius="lg"><card.icon size={30}/></ThemeIcon>
        </Group>
      </Card>)}
    </SimpleGrid>

    <Grid gap="md" mt="md" className="dashboard-main-grid">
      <Grid.Col span={{base:12,md:6,lg:6}}>
        <Card className="dashboard-panel dashboard-reference-chart" radius="lg" withBorder h="100%">
          <Group justify="space-between" mb="sm">
            <Group gap="xs">
              <ThemeIcon color="blue" variant="light"><IconChartBar size={21}/></ThemeIcon>
              <div><Text fw={800} size="sm">Academic Overview</Text><Text c="dimmed" size="xs">Monthly attendance and class performance</Text></div>
            </Group>
            <SegmentedControl size="xs" value={period} onChange={setPeriod} data={[{label:'6M',value:'6'},{label:'12M',value:'12'}]}/>
          </Group>
          <Group justify="center" gap="md" mb="xs">
            <Text size="xs"><span className="dashboard-chart-key key-blue"/> Present</Text>
            <Text size="xs"><span className="dashboard-chart-key key-green"/> Absent</Text>
          </Group>
          <div className="dashboard-recharts dashboard-primary-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={studentChart} margin={{top:10,right:8,left:-18,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" vertical={false}/>
                <XAxis dataKey="month" tick={{fontSize:10}}/>
                <YAxis tick={{fontSize:10}}/>
                <ChartTooltip/>
                <Line type="monotone" dataKey="present" name="Present" stroke="#0875e8" strokeWidth={3} dot={{r:3,fill:'#0875e8'}} activeDot={{r:5}}/>
                <Line type="monotone" dataKey="absent" name="Absent" stroke="#10ad83" strokeWidth={3} dot={{r:3,fill:'#10ad83'}} activeDot={{r:5}}/>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </Grid.Col>

      <Grid.Col span={{base:12,md:12,lg:3}}>
        <Card className="dashboard-panel dashboard-quick-panel" radius="lg" withBorder h="100%">
          <Group gap="xs" mb="md">
            <ThemeIcon color="yellow" variant="light"><IconBolt size={20}/></ThemeIcon>
            <Text fw={800} size="sm">Quick Actions</Text>
          </Group>
          <SimpleGrid cols={2} spacing="xs" className="dashboard-quick-grid">
            {quickActions.map((action)=><button
              type="button"
              key={action.path}
              className={`dashboard-quick-action tone-${action.tone}`}
              onClick={()=>navigate(action.path)}
            >
              <span className="dashboard-quick-icon"><action.icon size={22}/></span>
              <span className="dashboard-quick-label">{action.label}</span>
              <span className="dashboard-quick-description">{action.description}</span>
            </button>)}
          </SimpleGrid>
        </Card>
      </Grid.Col>

      <Grid.Col span={{base:12,md:6,lg:3}}>
        <Card className="dashboard-panel dashboard-side-panel" radius="lg" withBorder h="100%">
          <Group justify="space-between" mb="md">
            <Group gap="xs"><ThemeIcon color="violet" variant="light"><IconCalendarEvent size={20}/></ThemeIcon><Text fw={800} size="sm">Upcoming Events</Text></Group>
            <button className="dashboard-view-link" onClick={()=>navigate('/events')}>View All →</button>
          </Group>
          {loading?<Stack gap="sm"><Skeleton height={54}/><Skeleton height={54}/><Skeleton height={54}/></Stack>:events.length
            ?<Stack gap="sm">{events.map(event=><div className="dashboard-event-row" key={event._id}>
              <div className="dashboard-event-date"><Text size="xs" fw={750} ta="center">{formatNepaliDate(event.scheduledAt)}</Text></div>
              <div className="dashboard-event-info"><Text fw={700} size="sm" lineClamp={1}>{event.name}</Text><Text c="dimmed" size="xs">{event.classRange||event.scope||'School event'} · {new Date(event.scheduledAt).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'})}</Text></div>
              <Badge color={event.type==='quiz'?'blue':'teal'} variant="light">{event.type||'Event'}</Badge>
            </div>)}</Stack>
            :<div className="dashboard-empty-state"><ThemeIcon size={42} radius="xl" color="violet" variant="light"><IconCalendarEvent size={22}/></ThemeIcon><Text fw={650} size="sm">No upcoming events</Text><Text c="dimmed" size="xs">Scheduled school events appear here.</Text></div>}
        </Card>
      </Grid.Col>

      {isAdmin && (
      <Grid.Col span={{base:12,md:6,lg:6}}>
        <Card className="dashboard-panel dashboard-lower-panel" radius="lg" withBorder h="100%">
          <Group justify="space-between" mb="md">
            <Group gap="xs"><ThemeIcon color="orange" variant="light"><IconBolt size={20}/></ThemeIcon><Text fw={800} size="sm">Recent Activities</Text></Group>
            <button className="dashboard-view-link" onClick={()=>navigate(isTeacher ? '/my-class-students' : '/students')}>View All →</button>
          </Group>
          {loading?<Stack gap="sm"><Skeleton height={42}/><Skeleton height={42}/><Skeleton height={42}/></Stack>:activities.length
            ?<Stack gap="md" className="dashboard-activity-list">{activities.map(activity=><div className="dashboard-activity-row" key={activity.id}>
              <span className={`dashboard-activity-dot tone-${activity.tone}`}/>
              <div><Text size="sm" fw={700}>{activity.title}</Text><Text size="xs" c="dimmed">{activity.detail}</Text></div>
              <Text size="xs" c="dimmed" className="dashboard-activity-time">{formatNepaliDate(activity.at)}</Text>
            </div>)}</Stack>
            :<div className="dashboard-empty-state"><IconClock size={28}/><Text size="sm" fw={650}>No recent activity available</Text><Text size="xs" c="dimmed">New admissions and recorded payments appear here.</Text></div>}
        </Card>
      </Grid.Col>

      )}
      <Grid.Col span={{base:12,md:6,lg:3}}>
        <Card className="dashboard-panel dashboard-lower-panel" radius="lg" withBorder h="100%">
          <Group gap="xs" mb="sm"><ThemeIcon color="teal" variant="light"><IconActivity size={20}/></ThemeIcon><Text fw={800} size="sm">Attendance Rate</Text></Group>
          <div className="dashboard-attendance-content">
            <RingProgress size={136} thickness={14} roundCaps sections={[{value:attendanceRate,color:'#16bd83'},{value:100-attendanceRate,color:'#e6eaf2'}]} label={<Stack align="center" gap={0}><Title order={2}>{loading?'—':attendanceRate+'%'}</Title><Text size="xs" c="dimmed">Present</Text></Stack>}/>
            <Stack gap="xs">
              <Group gap={7}><span className="dashboard-dot dashboard-green"/> <Text size="sm">Present</Text><Text fw={750} size="sm">{loading?'—':totalPresent.toLocaleString()}</Text></Group>
              <Group gap={7}><span className="dashboard-dot dashboard-orange"/> <Text size="sm">Absent</Text><Text fw={750} size="sm">{loading?'—':totalAbsent.toLocaleString()}</Text></Group>
              <Group gap={7}><span className="dashboard-dot dashboard-grey"/> <Text size="sm">Leave</Text><Text fw={750} size="sm">{loading?'—':totalLeave.toLocaleString()}</Text></Group>
            </Stack>
          </div>
          <Text size="xs" c="dimmed" ta="center">Based on recorded attendance this month.</Text>
        </Card>
      </Grid.Col>

      {isAdmin && (
      <Grid.Col span={{base:12,md:6,lg:3}}>
        <Card className="dashboard-panel dashboard-lower-panel dashboard-fee-panel" radius="lg" withBorder h="100%">
          <Group justify="space-between" mb="sm">
            <Group gap="xs">
              <ThemeIcon color="violet" variant="light"><IconWallet size={20}/></ThemeIcon>
              <div><Text fw={800} size="sm">Fee Collection</Text><Text c="dimmed" size="xs">Recorded payments over time</Text></div>
            </Group>
            <Badge color="violet" variant="light">6–12 months</Badge>
          </Group>
          <Title order={3} c="violet">{loading?'—':money(revenue)}</Title>
          <Text size="xs" c="dimmed">Total recorded paid amount</Text>
          <div className="dashboard-recharts dashboard-fee-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={feeChart} margin={{top:12,right:8,left:-18,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" vertical={false}/>
                <XAxis dataKey="month" tick={{fontSize:10}}/>
                <YAxis tick={{fontSize:9}}/>
                <ChartTooltip formatter={(v)=>money(Number(v))}/>
                <Line type="monotone" dataKey="collected" name="Collected" stroke="#8246e8" strokeWidth={3} dot={{r:4,fill:'#8246e8'}}/>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </Grid.Col>

      )}
    </Grid>
  </div>;
}
