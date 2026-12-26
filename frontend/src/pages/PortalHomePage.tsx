import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, Divider, Group, SimpleGrid, Stack, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { formatNepaliDateTime } from '../lib/calendarDates';
import { useAuth } from '../lib/useAuth';

type StudentQuiz = {
  _id: string;
  title: string;
  description?: string;
  subject?: string;
  className?: string;
  section?: string;
  status: 'draft' | 'scheduled' | 'live' | 'paused' | 'completed' | 'cancelled';
  programmeType?: string;
  selectionDate?: string;
  finalCompetitionDate?: string;
  scheduledAt?: string;
  durationMinutes?: number;
  totalMarks?: number;
  attemptCount?: number;
};

type StudentQuizResult = {
  _id: string;
  quizId?: StudentQuiz | string;
  participantName?: string;
  status: string;
  totalScore: number;
  maxScore: number;
  percentage: number;
  rank?: number;
  submittedAt?: string;
};

type PaginatedQuizzes = { data: StudentQuiz[] };

const statusColor = (status: string) => ({
  live: 'green',
  scheduled: 'blue',
  paused: 'yellow',
  completed: 'gray',
  cancelled: 'red',
}[status] ?? 'gray');

export function PortalHomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState<StudentQuiz[]>([]);
  const [results, setResults] = useState<StudentQuizResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectionPins, setSelectionPins] = useState<Record<string, string>>({});
  const [joiningQuizId, setJoiningQuizId] = useState<string | null>(null);

  const loadStudentPortal = useCallback(async () => {
    if (user?.role !== 'student') return;
    try {
      const [quizResponse, resultResponse] = await Promise.all([
        api.get<PaginatedQuizzes>('/quiz/quizzes?page=1&limit=50'),
        api.get<StudentQuizResult[]>('/quiz/my-results'),
      ]);
      setQuizzes(quizResponse.data.data ?? []);
      setResults(resultResponse.data ?? []);
    } catch {
      notifications.show({
        title: 'Could not load your quiz portal',
        message: 'Please refresh the page or contact your quiz organizer.',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    void loadStudentPortal();
    const refresh = window.setInterval(() => void loadStudentPortal(), 15_000);
    return () => window.clearInterval(refresh);
  }, [loadStudentPortal]);

  const openStudentQuiz = async (quiz: StudentQuiz) => {
    if (quiz.status !== 'live') return;
    const pin = selectionPins[quiz._id]?.trim();
    if (quiz.selectionDate && !/^\d{6}$/.test(pin ?? '')) {
      notifications.show({ title: 'Enter the session PIN', message: 'Ask your quiz organizer for the six-digit selection PIN.', color: 'yellow' });
      return;
    }
    setJoiningQuizId(quiz._id);
    try {
      await api.post(`/quiz/quizzes/${quiz._id}/join`, quiz.selectionDate ? { pin } : {});
      navigate(`/quiz/live/${quiz._id}`);
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      notifications.show({
        title: 'Could not enter selection',
        message: Array.isArray(message) ? message.join(', ') : message || 'Check the PIN and scheduled session time.',
        color: 'red',
      });
    } finally {
      setJoiningQuizId(null);
    }
  };

  const signOut = async () => {
    try {
      await logout();
    } catch {
      notifications.show({
        title: 'Signed out on this device',
        message: 'The server could not confirm sign-out. Your local session has been cleared.',
        color: 'yellow',
      });
    } finally {
      navigate('/login', { replace: true });
    }
  };

  if (user?.role === 'student') {
    const selectionQuizzes = quizzes.filter((quiz) =>
      Boolean(quiz.selectionDate) || quiz.programmeType === 'subject_classroom',
    );
    const availableQuizzes = selectionQuizzes.filter((quiz) =>
      ['scheduled', 'live', 'paused'].includes(quiz.status),
    );
    const completedQuizzes = selectionQuizzes.filter((quiz) => quiz.status === 'completed');

    return (
      <div className="page">
        <Stack gap="xl">
          <Group justify="space-between" align="flex-start">
            <div>
              <Text c="dimmed" size="sm">STUDENT PORTAL</Text>
              <Title order={2}>My quiz portal</Title>
              <Text c="dimmed" mt={4}>View selection quizzes assigned to you, complete your attempt, and check your results.</Text>
            </div>
            <Button variant="default" onClick={() => void signOut()}>Sign out</Button>
          </Group>

          {loading ? <Text c="dimmed">Loading your quizzes and results…</Text> : (
            <>
              <SimpleGrid cols={{ base: 1, sm: 3 }}>
                <Card withBorder radius="md">
                  <Text size="sm" c="dimmed">Available / upcoming</Text>
                  <Title order={2}>{availableQuizzes.length}</Title>
                </Card>
                <Card withBorder radius="md">
                  <Text size="sm" c="dimmed">Completed selection quizzes</Text>
                  <Title order={2}>{completedQuizzes.length}</Title>
                </Card>
                <Card withBorder radius="md">
                  <Text size="sm" c="dimmed">My recorded attempts</Text>
                  <Title order={2}>{results.length}</Title>
                </Card>
              </SimpleGrid>

              <section>
                <Group justify="space-between" mb="sm">
                  <Title order={3}>Selection quizzes</Title>
                  <Badge variant="light">{availableQuizzes.length} available or upcoming</Badge>
                </Group>
                {availableQuizzes.length === 0 ? (
                  <Card withBorder radius="md"><Text c="dimmed">There are no selection quizzes available for your class right now.</Text></Card>
                ) : (
                  <SimpleGrid cols={{ base: 1, md: 2 }}>
                    {availableQuizzes.map((quiz) => (
                      <Card key={quiz._id} withBorder radius="md">
                        <Stack gap="sm">
                          <Group justify="space-between" align="flex-start">
                            <Title order={4}>{quiz.title}</Title>
                            <Badge color={statusColor(quiz.status)}>{quiz.status.replaceAll('_', ' ')}</Badge>
                          </Group>
                          <Text size="sm" c="dimmed">{quiz.description || quiz.subject || 'Quiz selection'}</Text>
                          <Group gap="xs">
                            {(quiz.className || quiz.section) && <Badge variant="outline">{[quiz.className, quiz.section].filter(Boolean).join(' · ')}</Badge>}
                            {quiz.totalMarks !== undefined && <Badge variant="outline">{quiz.totalMarks} marks</Badge>}
                            {quiz.durationMinutes && <Badge variant="outline">{quiz.durationMinutes} min</Badge>}
                          </Group>
                          {(quiz.selectionDate || quiz.scheduledAt) && (
                            <Text size="xs" c="dimmed">Selection: {formatNepaliDateTime(quiz.selectionDate || quiz.scheduledAt!)}</Text>
                          )}
                          {quiz.selectionDate && quiz.status === 'live' && (
                            <TextInput
                              label="Live selection PIN"
                              placeholder="Enter 6-digit PIN"
                              maxLength={6}
                              inputMode="numeric"
                              value={selectionPins[quiz._id] ?? ''}
                              onChange={(event) => setSelectionPins((current) => ({ ...current, [quiz._id]: event.currentTarget.value.replace(/\D/g, '').slice(0, 6) }))}
                            />
                          )}
                          <Button
                            fullWidth
                            disabled={quiz.status !== 'live'}
                            loading={joiningQuizId === quiz._id}
                            onClick={() => void openStudentQuiz(quiz)}
                          >
                            {quiz.status === 'live' ? (quiz.selectionDate ? 'Verify PIN & enter selection' : 'Open quiz') : quiz.status === 'paused' ? 'Quiz paused' : 'Waiting for organizer'}
                          </Button>
                        </Stack>
                      </Card>
                    ))}
                  </SimpleGrid>
                )}
              </section>

              <Divider />
              <section>
                <Title order={3} mb="sm">My results</Title>
                {results.length === 0 ? (
                  <Card withBorder radius="md"><Text c="dimmed">Your submitted quiz results will appear here.</Text></Card>
                ) : (
                  <Stack gap="sm">
                    {results.map((result) => {
                      const quiz = typeof result.quizId === 'object' ? result.quizId : undefined;
                      return (
                        <Card key={result._id} withBorder radius="md">
                          <Group justify="space-between" align="center">
                            <div>
                              <Text fw={600}>{quiz?.title || result.participantName || 'Quiz result'}</Text>
                              <Text size="xs" c="dimmed">{result.status.replaceAll('_', ' ')}{result.submittedAt ? ` · ${formatNepaliDateTime(result.submittedAt)}` : ''}</Text>
                            </div>
                            <Group gap="xs">
                              <Badge color="indigo">{result.totalScore} / {result.maxScore}</Badge>
                              <Badge variant="light">{Math.round(result.percentage)}%</Badge>
                              {result.rank && <Badge color="yellow">Rank #{result.rank}</Badge>}
                            </Group>
                          </Group>
                        </Card>
                      );
                    })}
                  </Stack>
                )}
              </section>
            </>
          )}
          <Group justify="flex-end">
            <Button variant="light" onClick={() => navigate('/my-timetable')}>My timetable</Button>
          </Group>
        </Stack>
      </div>
    );
  }

  const signOutParent = async () => {
    try {
      await logout();
    } catch {
      notifications.show({
        title: 'Signed out on this device',
        message: 'The server could not confirm sign-out. Your local session has been cleared.',
        color: 'yellow',
      });
    } finally {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="page">
      <Card withBorder radius="md" p="xl" maw={680} mx="auto" mt="xl">
        <Text c="dimmed" size="sm" tt="capitalize">{user?.role} portal</Text>
        <Title order={2} mt="xs">Welcome to EduTrack</Title>
        <Text c="dimmed" mt="sm">
          Your account is signed in. The {user?.role} workspace is not available yet.
          Contact your school administrator if you need access to another area.
        </Text>
        <Group mt="xl">
          <Button variant="light" onClick={() => navigate('/my-timetable')}>View timetable</Button>
          <Button variant="default" onClick={() => void signOutParent()}>Sign out</Button>
        </Group>
      </Card>
    </div>
  );
}
