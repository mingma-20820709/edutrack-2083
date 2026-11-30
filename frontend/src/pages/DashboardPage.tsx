import { useEffect, useState } from 'react';
import {
  Badge,
  Card,
  Grid,
  Group,
  Progress,
  RingProgress,
  SimpleGrid,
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
} from '@tabler/icons-react';
import api from '../lib/api';
import type { PaginatedResponse, Student, User } from '../types';
import { useAuth } from '../lib/AuthContext';

export function DashboardPage() {
  const { user } = useAuth();
  const [studentCount, setStudentCount] = useState(0);
  const [userCount, setUserCount] = useState(0);
  const [activeStudents, setActiveStudents] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 1 } }),
      user?.role === 'admin'
        ? api.get<PaginatedResponse<User>>('/users', { params: { page: 1, limit: 100 } })
        : Promise.resolve(null),
      api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 100, status: 'active' } }),
    ]).then(([students, users, active]) => {
      setStudentCount(students.data.pagination.total);
      setActiveStudents(active.data.pagination.total);
      if (users) setUserCount(users.data.pagination.total);
    }).catch(() => {
      // Data cards remain at zero if the API is unavailable.
    }).finally(() => setLoading(false));
  }, [user?.role]);

  const cards = [
    { label: 'Total students', value: studentCount, icon: IconSchool, color: 'blue' },
    { label: 'Active students', value: activeStudents, icon: IconUsers, color: 'teal' },
    { label: 'System users', value: userCount, icon: IconUserCog, color: 'violet' },
  ];

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">Monday, {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</Text>
          <Title order={2}>Good morning, {user?.username || 'EduTrack user'}</Title>
        </div>
        <Badge size="lg" variant="light" leftSection={<IconCircleCheck size={14} />}>
          System ready
        </Badge>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
        {cards.map((card) => (
          <Card key={card.label} radius="lg" withBorder className="metric-card">
            <Group justify="space-between" align="flex-start">
              <div>
                <Text c="dimmed" size="sm" fw={600}>{card.label}</Text>
                <Title order={2} mt={8}>{loading ? '—' : card.value}</Title>
              </div>
              <ThemeIcon size={46} radius="md" variant="light" color={card.color}>
                <card.icon size={24} />
              </ThemeIcon>
            </Group>
            <Text size="xs" c="dimmed" mt="lg">Live from the EduTrack database</Text>
          </Card>
        ))}
      </SimpleGrid>

      <Grid mt="lg">
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Card radius="lg" withBorder h="100%">
            <Group justify="space-between">
              <div>
                <Text fw={700}>Student activity</Text>
                <Text c="dimmed" size="sm">Current student status overview</Text>
              </div>
              <ThemeIcon variant="light" radius="md"><IconChartBar size={20} /></ThemeIcon>
            </Group>
            <div className="activity-chart">
              <div className="chart-row">
                <Text size="sm">Active</Text>
                <Progress value={studentCount ? Math.round((activeStudents / studentCount) * 100) : 0} color="teal" size="lg" radius="xl" />
              </div>
              <div className="chart-row">
                <Text size="sm">Other statuses</Text>
                <Progress value={studentCount ? Math.round(((studentCount - activeStudents) / studentCount) * 100) : 0} color="orange" size="lg" radius="xl" />
              </div>
            </div>
          </Card>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 4 }}>
          <Card radius="lg" withBorder h="100%" className="completion-card">
            <Text fw={700}>Profile readiness</Text>
            <Text c="dimmed" size="sm">Core modules available</Text>
            <RingProgress
              mt="xl"
              size={150}
              thickness={14}
              sections={[{ value: 45, color: 'blue' }]}
              label={<Text ta="center" size="xl" fw={800}>45%</Text>}
            />
          </Card>
        </Grid.Col>
      </Grid>
    </div>
  );
}
