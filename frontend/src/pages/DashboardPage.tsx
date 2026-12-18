import { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Card,
  Grid,
  Group,
  Progress,
  RingProgress,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconSchool,
  IconUserCog,
  IconUsers,
  IconChartBar,
  IconCircleCheck,
  IconActivity,
  IconCalendarStats,
} from '@tabler/icons-react';
import api from '../lib/api';
import type { PaginatedResponse, Student, User } from '../types';
import { useAuth } from '../lib/useAuth';
import { formatNepaliDate } from '../lib/calendarDates';

export function DashboardPage() {
  const { user } = useAuth();
  const [studentCount, setStudentCount] = useState(0);
  const [userCount, setUserCount] = useState(0);
  const [activeStudents, setActiveStudents] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 1 } }),
      user?.role === 'admin'
        ? api.get<PaginatedResponse<User>>('/users', { params: { page: 1, limit: 100 } })
        : Promise.resolve(null),
      api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 1, status: 'active' } }),
    ]).then(([students, users, active]) => {
      if (!mounted) return;
      setStudentCount(students.data.pagination.total);
      setActiveStudents(active.data.pagination.total);
      if (users) setUserCount(users.data.pagination.total);
    }).catch(() => {
      // Keep the dashboard usable with zero-state metrics if the API is unavailable.
    }).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, [user?.role]);

  const activeRate = studentCount > 0 ? Math.min(100, Math.round((activeStudents / studentCount) * 100)) : 0;
  const inactiveStudents = Math.max(0, studentCount - activeStudents);
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  }, []);

  const cards = [
    { label: 'Total students', value: studentCount, note: 'All enrolled learners', icon: IconSchool, tone: 'blue' },
    { label: 'Active students', value: activeStudents, note: 'Currently marked active', icon: IconUsers, tone: 'green' },
    ...(user?.role === 'admin' ? [{ label: 'System users', value: userCount, note: 'Registered school accounts', icon: IconUserCog, tone: 'violet' }] : []),
    { label: 'Active rate', value: `${activeRate}%`, note: 'Active students / total', icon: IconActivity, tone: 'orange' },
  ];

  return (
    <div className="page dashboard-page">
      <section className="dashboard-welcome">
        <div className="dashboard-welcome-content">
          <Badge className="dashboard-welcome-badge" variant="light" leftSection={<IconCalendarStats size={13} />}>
            {formatNepaliDate(new Date())}
          </Badge>
          <Title order={1}>{greeting}, {user?.username || 'EduTrack user'}!</Title>
          <Text className="dashboard-welcome-subtitle">Welcome to your school overview.</Text>
          <Text className="dashboard-welcome-caption">Learn · Grow · Excel</Text>
        </div>
        <div className="dashboard-welcome-art" aria-hidden="true">
          <div className="dashboard-orbit dashboard-orbit-one" />
          <div className="dashboard-orbit dashboard-orbit-two" />
          <ThemeIcon className="dashboard-welcome-icon" size={104} radius={30} variant="light">
            <IconSchool size={58} stroke={1.35} />
          </ThemeIcon>
        </div>
      </section>

      <SimpleGrid cols={{ base: 1, xs: 2, xl: 4 }} spacing="md" className="dashboard-metrics">
        {cards.map((card) => (
          <Card key={card.label} className={`dashboard-stat-card dashboard-stat-${card.tone}`} radius="lg" withBorder>
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              <div style={{ minWidth: 0 }}>
                <Text className="dashboard-stat-label">{card.label}</Text>
                <Title order={2} className="dashboard-stat-value">{loading ? '—' : card.value.toLocaleString()}</Title>
              </div>
              <ThemeIcon className="dashboard-stat-icon" size={52} radius="lg" variant="light">
                <card.icon size={27} stroke={1.8} />
              </ThemeIcon>
            </Group>
            <Group justify="space-between" align="center" mt="md">
              <Text className="dashboard-stat-note">{card.note}</Text>
              <IconCircleCheck className="dashboard-stat-check" size={17} />
            </Group>
          </Card>
        ))}
      </SimpleGrid>

      <Grid gutter="md" mt="md" className="dashboard-main-grid">
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Card className="dashboard-panel dashboard-student-panel" radius="lg" withBorder h="100%">
            <Group justify="space-between" mb="xl">
              <div>
                <Group gap="xs">
                  <ThemeIcon color="blue" variant="light" radius="md"><IconChartBar size={20} /></ThemeIcon>
                  <Text fw={800} size="lg">Student overview</Text>
                </Group>
                <Text c="dimmed" size="sm" mt={5}>Current enrollment and student status</Text>
              </div>
              <Badge color="blue" variant="light">Live data</Badge>
            </Group>
            <Group gap="lg" wrap="wrap" mb="sm">
              <Group gap={6}><span className="dashboard-legend-dot dashboard-dot-blue" /><Text size="xs" c="dimmed">Enrolled</Text></Group>
              <Group gap={6}><span className="dashboard-legend-dot dashboard-dot-green" /><Text size="xs" c="dimmed">Active</Text></Group>
              <Group gap={6}><span className="dashboard-legend-dot dashboard-dot-orange" /><Text size="xs" c="dimmed">Other status</Text></Group>
            </Group>
            <Stack gap="xl" className="dashboard-status-bars">
              <div>
                <Group justify="space-between" mb={8}>
                  <Group gap="xs"><span className="dashboard-legend-dot dashboard-dot-blue" /><Text fw={600} size="sm">Total students</Text></Group>
                  <Text fw={800} size="sm">{loading ? '—' : studentCount.toLocaleString()}</Text>
                </Group>
                <Progress value={100} color="blue" size="xl" radius="xl" />
              </div>
              <div>
                <Group justify="space-between" mb={8}>
                  <Group gap="xs"><span className="dashboard-legend-dot dashboard-dot-green" /><Text fw={600} size="sm">Active students</Text></Group>
                  <Text fw={800} size="sm">{loading ? '—' : activeStudents.toLocaleString()}</Text>
                </Group>
                <Progress value={activeRate} color="teal" size="xl" radius="xl" />
              </div>
              <div>
                <Group justify="space-between" mb={8}>
                  <Group gap="xs"><span className="dashboard-legend-dot dashboard-dot-orange" /><Text fw={600} size="sm">Other statuses</Text></Group>
                  <Text fw={800} size="sm">{loading ? '—' : inactiveStudents.toLocaleString()}</Text>
                </Group>
                <Progress value={studentCount ? Math.round((inactiveStudents / studentCount) * 100) : 0} color="orange" size="xl" radius="xl" />
              </div>
            </Stack>
            <Text c="dimmed" size="xs" mt="xl">Figures are retrieved from the current school database.</Text>
          </Card>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Card className="dashboard-panel dashboard-health-panel" radius="lg" withBorder h="100%">
            <Group gap="xs">
              <ThemeIcon color="teal" variant="light" radius="md"><IconActivity size={20} /></ThemeIcon>
              <Text fw={800} size="lg">Student activity</Text>
            </Group>
            <Text c="dimmed" size="sm" mt={5}>Active enrollment rate</Text>
            <RingProgress
              className="dashboard-ring"
              mt="md"
              size={174}
              thickness={17}
              roundCaps
              sections={[{ value: loading ? 0 : activeRate, color: '#10b981' }, { value: loading ? 0 : 100 - activeRate, color: '#f59e0b' }]}
              label={<Stack gap={0} align="center"><Title order={2}>{loading ? '—' : `${activeRate}%`}</Title><Text size="xs" c="dimmed">Active</Text></Stack>}
            />
            <Stack gap="xs" mt="md" w="100%">
              <Group justify="space-between"><Group gap="xs"><span className="dashboard-legend-dot dashboard-dot-green" /><Text size="sm">Active</Text></Group><Text fw={700} size="sm">{loading ? '—' : activeStudents.toLocaleString()}</Text></Group>
              <Group justify="space-between"><Group gap="xs"><span className="dashboard-legend-dot dashboard-dot-orange" /><Text size="sm">Other statuses</Text></Group><Text fw={700} size="sm">{loading ? '—' : inactiveStudents.toLocaleString()}</Text></Group>
            </Stack>
          </Card>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Card className="dashboard-panel dashboard-side-panel" radius="lg" withBorder h="100%">
            <Group justify="space-between" mb="md">
              <Group gap="xs"><ThemeIcon color="violet" variant="light" radius="md"><IconCalendarStats size={19} /></ThemeIcon><Text fw={800}>Upcoming events</Text></Group>
              <Badge color="violet" variant="light">Events</Badge>
            </Group>
            <Stack align="center" justify="center" gap="xs" className="dashboard-empty-state">
              <ThemeIcon size={48} radius="xl" color="violet" variant="light"><IconCalendarStats size={25} /></ThemeIcon>
              <Text fw={650} size="sm">No upcoming events to display</Text>
              <Text c="dimmed" size="xs" ta="center">Scheduled school events will appear here.</Text>
            </Stack>
          </Card>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6, lg: 4 }}>
          <Card className="dashboard-panel dashboard-side-panel" radius="lg" withBorder h="100%">
            <Group gap="xs" mb="md"><ThemeIcon color="orange" variant="light" radius="md"><IconChartBar size={19} /></ThemeIcon><Text fw={800}>Fee collection</Text></Group>
            <Stack align="center" justify="center" className="dashboard-empty-state">
              <Text fw={650} size="sm">Fee analytics not connected</Text>
              <Text c="dimmed" size="xs" ta="center">Collection totals will appear when fee summary data is available.</Text>
            </Stack>
          </Card>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6, lg: 4 }}>
          <Card className="dashboard-panel dashboard-side-panel" radius="lg" withBorder h="100%">
            <Group gap="xs" mb="md"><ThemeIcon color="teal" variant="light" radius="md"><IconActivity size={19} /></ThemeIcon><Text fw={800}>Attendance rate</Text></Group>
            <Stack align="center" justify="center" className="dashboard-empty-state">
              <Text fw={650} size="sm">Attendance analytics not connected</Text>
              <Text c="dimmed" size="xs" ta="center">Daily attendance summaries will appear here.</Text>
            </Stack>
          </Card>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Card className="dashboard-panel dashboard-side-panel" radius="lg" withBorder h="100%">
            <Group gap="xs" mb="md"><ThemeIcon color="yellow" variant="light" radius="md"><IconActivity size={19} /></ThemeIcon><Text fw={800}>Recent activities</Text></Group>
            <Stack align="center" justify="center" className="dashboard-empty-state">
              <Text fw={650} size="sm">No recent activities available</Text>
              <Text c="dimmed" size="xs" ta="center">Recent school actions will appear here when activity data is connected.</Text>
            </Stack>
          </Card>
        </Grid.Col>
      </Grid>
    </div>
  );
}
