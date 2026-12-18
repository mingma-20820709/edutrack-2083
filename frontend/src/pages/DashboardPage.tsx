import { useEffect, useMemo, useState } from 'react';
import { Badge, Card, Grid, Group, Progress, RingProgress, SimpleGrid, Stack, Text, ThemeIcon, Title, Skeleton } from '@mantine/core';
import { IconSchool, IconUsers, IconUserCog, IconActivity, IconCalendarStats, IconChartBar, IconWallet, IconBolt, IconCalendarEvent, IconArrowUpRight } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import type { PaginatedResponse, Student, User } from '../types';
import { useAuth } from '../lib/useAuth';
import { formatNepaliDate } from '../lib/calendarDates';

type DashboardEvent = { _id: string; name: string; type?: string; scope?: string; scheduledAt: string; status?: string; classRange?: string };
export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [studentCount, setStudentCount] = useState(0);
  const [userCount, setUserCount] = useState(0);
  const [activeStudents, setActiveStudents] = useState(0);
  const [events, setEvents] = useState<DashboardEvent[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let mounted = true;
    const requests = [
      api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 1 } }),
      api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 1, status: 'active' } }),
      user?.role === 'admin' ? api.get<PaginatedResponse<User>>('/users', { params: { page: 1, limit: 100 } }) : Promise.resolve(null),
      api.get<DashboardEvent[]>('/events').catch(() => ({ data: [] as DashboardEvent[] })),
    ] as const;
    Promise.all(requests).then(([students, active, users, eventResponse]) => {
      if (!mounted) return;
      setStudentCount(students.data.pagination.total);
      setActiveStudents(active.data.pagination.total);
      if (users) setUserCount(users.data.pagination.total);
      const now = new Date();
      setEvents(eventResponse.data.filter((event) => event.scheduledAt && new Date(event.scheduledAt) >= new Date(now.getFullYear(), now.getMonth(), now.getDate()))
        .sort((x, y) => new Date(x.scheduledAt).getTime() - new Date(y.scheduledAt).getTime()).slice(0, 4));
    }).catch(() => undefined).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [user?.role]);
  const activeRate = studentCount ? Math.min(100, Math.round(activeStudents / studentCount * 100)) : 0;
  const otherStudents = Math.max(0, studentCount - activeStudents);
  const greeting = useMemo(() => { const hour = new Date().getHours(); return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'; }, []);
  const cards = [
    { label: 'Total Students', value: studentCount, note: 'Enrolled learners', icon: IconUsers, tone: 'blue' },
    { label: 'Active Students', value: activeStudents, note: 'Currently active', icon: IconSchool, tone: 'green' },
    ...(user?.role === 'admin' ? [{ label: 'System Users', value: userCount, note: 'Registered accounts', icon: IconUserCog, tone: 'violet' }] : []),
    { label: 'Active Rate', value: `${activeRate}%`, note: 'Active student ratio', icon: IconActivity, tone: 'orange' },
  ];
  return <div className="page dashboard-page">
    <section className="dashboard-welcome">
      <div className="dashboard-welcome-content">
        <Badge className="dashboard-welcome-badge" variant="light" leftSection={<IconCalendarStats size={13}/>}>{formatNepaliDate(new Date())} (B.S.)</Badge>
        <Title order={1}>Welcome back, {user?.username || 'there'}!</Title>
        <Text className="dashboard-welcome-subtitle">{greeting}, {formatNepaliDate(new Date())} (B.S.)</Text>
        <Text className="dashboard-welcome-caption">Education for a brighter future</Text>
      </div>
      <div className="dashboard-welcome-landscape" aria-hidden="true"><div className="dashboard-sun"/><div className="dashboard-mountain mountain-back"/><div className="dashboard-mountain mountain-front"/><div className="dashboard-stupa"><span/></div></div>
    </section>
    <SimpleGrid cols={{base:1,xs:2,xl:4}} spacing="md" className="dashboard-metrics">
      {cards.map((card) => <Card key={card.label} className={`dashboard-stat-card dashboard-stat-${card.tone}`} radius="lg" withBorder>
        <Group justify="space-between" align="center" wrap="nowrap">
          <div style={{minWidth:0}}><Text className="dashboard-stat-label">{card.label}</Text><Title order={2} className="dashboard-stat-value">{loading ? '—' : card.value.toLocaleString()}</Title></div>
          <ThemeIcon className="dashboard-stat-icon" size={58} radius="lg"><card.icon size={30}/></ThemeIcon>
        </Group>
        <Group justify="space-between" mt="sm"><Text className="dashboard-stat-note">{card.note}</Text><IconArrowUpRight className="dashboard-stat-check" size={18}/></Group>
      </Card>)}
    </SimpleGrid>
    <Grid gutter="md" mt="md" className="dashboard-main-grid">
      <Grid.Col span={{base:12,lg:8}}>
        <Card className="dashboard-panel dashboard-student-panel" radius="lg" withBorder h="100%">
          <Group justify="space-between" mb="lg"><Group gap="xs"><ThemeIcon color="blue" variant="light" radius="md"><IconChartBar size={21}/></ThemeIcon><div><Text fw={800} size="lg">Student Overview</Text><Text c="dimmed" size="xs">Live enrollment and status summary</Text></div></Group><Badge color="blue" variant="light">Live data</Badge></Group>
          <div className="dashboard-legend"><span><i className="dashboard-dot-blue"/>Enrolled</span><span><i className="dashboard-dot-green"/>Active</span><span><i className="dashboard-dot-orange"/>Other status</span></div>
          <div className="dashboard-chart-bars">
            {[{label:'Total enrolled',value:studentCount,color:'blue',pct:100},{label:'Active students',value:activeStudents,color:'green',pct:activeRate},{label:'Other statuses',value:otherStudents,color:'orange',pct:studentCount ? otherStudents/studentCount*100 : 0}].map((item)=> <div className="dashboard-chart-row" key={item.label}><Group justify="space-between" mb={7}><Text size="sm" fw={600}>{item.label}</Text><Text size="sm" fw={800}>{loading?'—':item.value.toLocaleString()}</Text></Group><Progress value={loading?0:item.pct} color={item.color} size={17} radius="xl"/></div>)}
          </div>
          <Text c="dimmed" size="xs" mt="lg">Counts are supplied by your school database.</Text>
        </Card>
      </Grid.Col>
      <Grid.Col span={{base:12,lg:4}}>
        <Card className="dashboard-panel dashboard-side-panel" radius="lg" withBorder h="100%">
          <Group justify="space-between" mb="md"><Group gap="xs"><ThemeIcon color="violet" variant="light" radius="md"><IconCalendarEvent size={20}/></ThemeIcon><Text fw={800}>Upcoming Events</Text></Group><button className="dashboard-view-link" onClick={()=>navigate('/events')}>View all →</button></Group>
          {loading ? <Stack gap="sm"><Skeleton height={54}/><Skeleton height={54}/></Stack> : events.length ? <Stack gap="sm">{events.map((event)=> <div className="dashboard-event-row" key={event._id}><div className="dashboard-event-date"><Text size="xs" fw={700}>{formatNepaliDate(event.scheduledAt).split(' ')[1] || 'मिति'}</Text><Title order={3}>{new Date(event.scheduledAt).getDate()}</Title></div><div className="dashboard-event-info"><Text fw={700} size="sm" lineClamp={1}>{event.name}</Text><Text c="dimmed" size="xs">{event.classRange || event.scope || 'School event'} · {new Date(event.scheduledAt).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'})}</Text></div><Badge color={event.type==='quiz'?'blue':'teal'} variant="light">{event.type || 'Event'}</Badge></div>)}</Stack> : <div className="dashboard-empty-state"><ThemeIcon size={42} radius="xl" color="violet" variant="light"><IconCalendarEvent size={22}/></ThemeIcon><Text fw={650} size="sm">No upcoming events</Text><Text c="dimmed" size="xs">Your scheduled school events will appear here.</Text></div>}
        </Card>
      </Grid.Col>
      <Grid.Col span={{base:12,md:6,lg:4}}>
        <Card className="dashboard-panel dashboard-lower-panel" radius="lg" withBorder h="100%"><Group gap="xs" mb="md"><ThemeIcon color="violet" variant="light" radius="md"><IconWallet size={20}/></ThemeIcon><Text fw={800}>Fee Collection</Text></Group><div className="dashboard-empty-state"><Text fw={650} size="sm">Fee analytics not connected</Text><Text c="dimmed" size="xs">Collection summaries will appear here when the finance summary endpoint is available.</Text></div></Card>
      </Grid.Col>
      <Grid.Col span={{base:12,md:6,lg:4}}>
        <Card className="dashboard-panel dashboard-lower-panel" radius="lg" withBorder h="100%"><Group gap="xs" mb="md"><ThemeIcon color="teal" variant="light" radius="md"><IconActivity size={20}/></ThemeIcon><Text fw={800}>Attendance Rate</Text></Group><RingProgress size={148} thickness={15} roundCaps sections={[{value:loading?0:activeRate,color:'#10b981'},{value:loading?0:100-activeRate,color:'#cbd5e1'}]} label={<Stack align="center" gap={0}><Title order={2}>{loading?'—':`${activeRate}%`}</Title><Text size="xs" c="dimmed">Active students</Text></Stack>}/><Text c="dimmed" size="xs" ta="center" mt="sm">This ring represents active enrollment, not attendance.</Text></Card>
      </Grid.Col>
      <Grid.Col span={{base:12,lg:4}}>
        <Card className="dashboard-panel dashboard-lower-panel" radius="lg" withBorder h="100%"><Group gap="xs" mb="md"><ThemeIcon color="orange" variant="light" radius="md"><IconBolt size={20}/></ThemeIcon><Text fw={800}>Recent Activities</Text></Group><div className="dashboard-empty-state"><Text fw={650} size="sm">Activity feed not connected</Text><Text c="dimmed" size="xs">Recent school actions will appear here when audit activity is available.</Text></div></Card>
      </Grid.Col>
    </Grid>
  </div>;
}
