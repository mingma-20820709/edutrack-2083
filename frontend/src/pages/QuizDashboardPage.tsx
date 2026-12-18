import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, Card, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import {
  IconArrowLeft,
  IconBook,
  IconCalendarEvent,
  IconPlayerPlay,
  IconShieldCheck,
  IconTrophy,
  IconUsersGroup,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { formatNepaliDateTime } from '../lib/calendarDates';
import { useAuth } from '../lib/useAuth';
import type { House, Quiz } from '../types';

type QuizEvent = {
  _id: string;
  name: string;
  type: string;
  subject: string;
  classRange: string;
  difficulty: string;
  questionCount: number;
  scheduledAt: string;
  status: string;
  capacity: number;
  groupCount: number;
  membersPerGroup: number;
  applicationsOpen: boolean;
  participants: Array<{ name: string; type: string; score: number; status: string; groupNumber?: number; isCaptain?: boolean }>;
  rounds: Array<{ name: string; status: string }>;
};

type AnalyticsData = {
  totalQuizzes: number;
  liveQuizzes: number;
  scheduledQuizzes: number;
  completedQuizzes: number;
  totalQuestions: number;
  approvedQuestions: number;
  pendingQuestions: number;
  totalAttempts: number;
  recentQuizzes: Quiz[];
};

const pretty = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export function QuizDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { eventId } = useParams<{ eventId?: string }>();
  const [events, setEvents] = useState<QuizEvent[]>([]);
  const [houses, setHouses] = useState<House[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const isStaff = !['student', 'parent'].includes(user?.role || '');

  const load = useCallback(async () => {
    try {
      const [eventsRes, housesRes, analyticsRes] = await Promise.all([
        api.get<QuizEvent[]>('/events').catch(() => ({ data: [] as QuizEvent[] })),
        api.get<House[]>('/houses').catch(() => ({ data: [] as House[] })),
        isStaff
          ? api.get<AnalyticsData>('/quiz/analytics').catch(() => ({ data: null }))
          : Promise.resolve({ data: null }),
      ]);
      setEvents(eventsRes.data);
      setHouses(housesRes.data);
      setAnalytics(analyticsRes.data);
    } catch {
      notifications.show({ title: 'Could not load quiz & event overview', message: 'Please try again.', color: 'red' });
    } finally {
      setLoading(false);
    }
  }, [isStaff]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const event = eventId ? events.find((e) => e._id === eventId) : null;

  if (loading) {
    return (
      <Stack gap="xl" className="quiz-page">
        <Text c="dimmed">Loading Quiz & Event Management…</Text>
      </Stack>
    );
  }

  if (eventId && !event) {
    return (
      <Stack gap="xl" className="quiz-page">
        <Group>
          <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} onClick={() => navigate('/events')}>
            Back to Event Manager
          </Button>
        </Group>
        <Card withBorder radius="md" padding="xl">
          <Stack align="center" py="xl">
            <IconCalendarEvent size={38} />
            <Title order={3}>Event not found</Title>
            <Text c="dimmed" ta="center">The requested quiz event could not be found.</Text>
            <Button onClick={() => navigate('/events')}>Go to Event Manager</Button>
          </Stack>
        </Card>
      </Stack>
    );
  }

  if (event) {
    return (
      <Stack gap="xl" className="quiz-page">
        <Group justify="space-between">
          <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} onClick={() => navigate('/events')}>
            Back to Event Manager
          </Button>
          <Button leftSection={<IconPlayerPlay size={16} />} onClick={() => navigate(`/quiz/manage?eventId=${event._id}`)}>
            Manage event quizzes
          </Button>
        </Group>
        <Card withBorder radius="md" padding="lg">
          <Group justify="space-between">
            <div>
              <Group gap="sm">
                <Title order={2}>{event.name}</Title>
                <Badge>{pretty(event.status)}</Badge>
              </Group>
              <Text c="dimmed" size="sm" mt={4}>
                {pretty(event.type)} · {event.subject} · Classes {event.classRange} · {formatNepaliDateTime(event.scheduledAt)}
              </Text>
            </div>
            <Badge size="lg" variant="light">{event.participants.length} participants</Badge>
          </Group>
        </Card>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <Card withBorder radius="md" padding="lg">
            <Title order={4} mb="sm">Rounds</Title>
            <Stack gap="xs">
              {event.rounds.map((r, idx) => (
                <Group key={idx} justify="space-between">
                  <Text size="sm">{r.name}</Text>
                  <Badge variant="light">{pretty(r.status)}</Badge>
                </Group>
              ))}
            </Stack>
          </Card>
          <Card withBorder radius="md" padding="lg">
            <Title order={4} mb="sm">Top Participants</Title>
            <Stack gap="xs">
              {[...event.participants]
                .sort((a, b) => b.score - a.score)
                .slice(0, 8)
                .map((p, idx) => (
                  <Group key={idx} justify="space-between">
                    <Text size="sm">{idx + 1}. {p.name}</Text>
                    <Badge color="indigo">{p.score} pts</Badge>
                  </Group>
                ))}
            </Stack>
          </Card>
        </SimpleGrid>
      </Stack>
    );
  }

  return (
    <Stack gap="xl" className="quiz-page">
      <Group justify="space-between" align="flex-end">
        <div>
          <Text size="sm" c="dimmed" fw={600} mb={4}>QUIZ & EVENT MANAGEMENT</Text>
          <Title order={1}>Quiz & Event Hub</Title>
          <Text c="dimmed" mt={6}>
            Unified platform for subject-wise classroom quizzes, class/house quizzes, and inter-class/inter-house/inter-school events.
          </Text>
        </div>
        <Group>
          {isStaff && (
            <Button leftSection={<IconPlayerPlay size={16} />} onClick={() => navigate('/quiz/manage')}>
              Manage quizzes
            </Button>
          )}
          <Button variant="light" leftSection={<IconTrophy size={16} />} onClick={() => navigate('/quiz/results')}>
            Results & reports
          </Button>
        </Group>
      </Group>

      {analytics && (
        <SimpleGrid cols={{ base: 2, sm: 4 }}>
          <Card withBorder radius="md" padding="lg">
            <Text size="sm" c="dimmed">Total quizzes</Text>
            <Title order={2} mt={4}>{analytics.totalQuizzes}</Title>
            <Text size="xs" c="green" mt={4}>{analytics.liveQuizzes} live · {analytics.scheduledQuizzes} scheduled</Text>
          </Card>
          <Card withBorder radius="md" padding="lg">
            <Text size="sm" c="dimmed">Question bank</Text>
            <Title order={2} mt={4}>{analytics.totalQuestions}</Title>
            <Text size="xs" c="dimmed" mt={4}>{analytics.approvedQuestions} approved · {analytics.pendingQuestions} pending</Text>
          </Card>
          <Card withBorder radius="md" padding="lg">
            <Text size="sm" c="dimmed">Quiz attempts</Text>
            <Title order={2} mt={4}>{analytics.totalAttempts}</Title>
            <Text size="xs" c="dimmed" mt={4}>{analytics.completedQuizzes} completed quizzes</Text>
          </Card>
          <Card withBorder radius="md" padding="lg">
            <Text size="sm" c="dimmed">Quiz events</Text>
            <Title order={2} mt={4}>{events.length}</Title>
            <Text size="xs" c="dimmed" mt={4}>
              {events.filter((e) => ['upcoming', 'live'].includes(e.status)).length} active competitions
            </Text>
          </Card>
        </SimpleGrid>
      )}

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
        {isStaff && (
          <Card withBorder radius="md" padding="lg">
            <Group mb="xs"><IconBook size={20} /><Title order={4}>1. Question Bank</Title></Group>
            <Text size="sm" c="dimmed" mb="md">Manage subject, GK, ICT, sports & cultural questions with approval and revision history.</Text>
            <Button variant="light" size="xs" onClick={() => navigate('/quiz/questions')}>Open Question Bank</Button>
          </Card>
        )}
        <Card withBorder radius="md" padding="lg">
          <Group mb="xs"><IconPlayerPlay size={20} /><Title order={4}>2. Quiz Management & Live Engine</Title></Group>
          <Text size="sm" c="dimmed" mb="md">Conduct subject-period quizzes, class/house quizzes, and live competition rounds.</Text>
          <Button variant="light" size="xs" onClick={() => navigate('/quiz/manage')}>Open Quizzes</Button>
        </Card>
        {isStaff && (
          <Card withBorder radius="md" padding="lg">
            <Group mb="xs"><IconShieldCheck size={20} /><Title order={4}>3. Houses & Competition Groups</Title></Group>
            <Text size="sm" c="dimmed" mb="md">Manage permanent houses, teacher recommendations, and competition group selections.</Text>
            <Button variant="light" size="xs" onClick={() => navigate('/houses-groups')}>Open Houses & Groups</Button>
          </Card>
        )}
        <Card withBorder radius="md" padding="lg">
          <Group mb="xs"><IconCalendarEvent size={20} /><Title order={4}>4. Event Management</Title></Group>
          <Text size="sm" c="dimmed" mb="md">Configure inter-class, inter-house & inter-school events, rounds, and organizers.</Text>
          <Button variant="light" size="xs" onClick={() => navigate('/events')}>Open Events</Button>
        </Card>
        <Card withBorder radius="md" padding="lg">
          <Group mb="xs"><IconTrophy size={20} /><Title order={4}>5. Results & Certificates</Title></Group>
          <Text size="sm" c="dimmed" mb="md">View leaderboards, house standings, question accuracy, and student/parent reports.</Text>
          <Button variant="light" size="xs" onClick={() => navigate('/quiz/results')}>Open Results</Button>
        </Card>
      </SimpleGrid>

      {houses.length > 0 && (
        <Card withBorder radius="md" padding="lg">
          <Group justify="space-between" mb="sm">
            <Group><IconUsersGroup size={18} /><Title order={4}>School Houses</Title></Group>
            {isStaff && <Button variant="subtle" size="xs" onClick={() => navigate('/houses-groups')}>Manage</Button>}
          </Group>
          <SimpleGrid cols={{ base: 2, sm: 4 }}>
            {houses.map((house) => (
              <Card key={house._id} withBorder radius="md" padding="sm">
                <Group justify="space-between">
                  <Text fw={700}>{house.name}</Text>
                  <Badge color={house.color}>{house.studentCount ?? 0}</Badge>
                </Group>
                <Text size="xs" c="dimmed" mt={4}>Max capacity: {house.maxMembers ?? 100}</Text>
              </Card>
            ))}
          </SimpleGrid>
        </Card>
      )}
    </Stack>
  );
}
