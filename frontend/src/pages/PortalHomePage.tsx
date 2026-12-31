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

type ParentDashboard = {
  parent: {
    id: string;
    displayName: string | null;
    displayNameNepali: string | null;
    profileImage: string | null;
    email: string | null;
    phoneNumber: string | null;
  };
  children: Array<{
    id: string;
    admissionNumber: string;
    name: string;
    nameNepali: string | null;
    profileImage: string | null;
    rollNumber: number | null;
    status: string;
    class: { name: string | null; section: string | null } | null;
    relationship: string;
    isPrimaryContact: boolean;
    permissions: {
      canViewResults: boolean;
      canViewAttendance: boolean;
      canReceiveNotifications: boolean;
    };
  }>;
  summary: { linkedChildren: number };
};

type PaginatedQuizzes = { data: StudentQuiz[] };

type StudentGkNote = {
  _id: string;
  title: string;
  titleNepali?: string;
  summary: string;
  summaryNepali?: string;
  knowledgeScope: 'NEPAL' | 'WORLD' | 'IQ';
  sections?: Array<{ heading: string; headingNepali?: string; body: string; bodyNepali?: string; order?: number }>;
};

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
  const [gkNotes, setGkNotes] = useState<StudentGkNote[]>([]);
  const [gkNotesLoading, setGkNotesLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectionPins, setSelectionPins] = useState<Record<string, string>>({});
  const [joiningQuizId, setJoiningQuizId] = useState<string | null>(null);
  const [parentDashboard, setParentDashboard] = useState<ParentDashboard | null>(null);
  const [parentLoading, setParentLoading] = useState(false);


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

  useEffect(() => {
    if (user?.role !== 'student') return;
    let active = true;
    setGkNotesLoading(true);
    api.get<{ items: StudentGkNote[] }>('/gk/notes', { params: { page: 1, limit: 6 } })
      .then((response) => { if (active) setGkNotes(response.data.items ?? []); })
      .catch(() => {
        if (active) notifications.show({
          title: 'GK learning notes are unavailable',
          message: 'Your quiz portal is still available. Please retry the notes page later.',
          color: 'yellow',
        });
      })
      .finally(() => { if (active) setGkNotesLoading(false); });
    return () => { active = false; };
  }, [user?.role]);

  useEffect(() => {
    if (user?.role !== 'parent') return;
    let active = true;
    setParentLoading(true);
    api.get<ParentDashboard>('/parent-students/me/profile')
      .then((response) => {
        if (active) setParentDashboard(response.data);
      })
      .catch(() => {
        if (active) notifications.show({
          title: 'Could not load your family dashboard',
          message: 'Please refresh the page or contact your school administrator.',
          color: 'red',
        });
      })
      .finally(() => {
        if (active) setParentLoading(false);
      });
    return () => { active = false; };
  }, [user?.role]);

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
                <Group justify="space-between" mb="sm">
                  <div>
                    <Title order={3}>GK learning library</Title>
                    <Text size="sm" c="dimmed">Verified and published notes from Nepal, the world and IQ learning areas.</Text>
                  </div>
                  <Button variant="light" onClick={() => navigate('/gk-notes')}>Open GK Notes</Button>
                </Group>
                {gkNotesLoading ? (
                  <Card withBorder radius="md"><Text c="dimmed">Loading published GK notes…</Text></Card>
                ) : gkNotes.length === 0 ? (
                  <Card withBorder radius="md">
                    <Text fw={600}>No published notes available yet</Text>
                    <Text size="sm" c="dimmed" mt={4}>New learning notes will appear here after Platform Admin verification and publication.</Text>
                    <Button mt="sm" variant="subtle" onClick={() => navigate('/gk-notes')}>Check GK Notes</Button>
                  </Card>
                ) : (
                  <SimpleGrid cols={{ base: 1, md: 2 }}>
                    {gkNotes.map((note) => (
                      <Card key={note._id} withBorder radius="md">
                        <Stack gap="xs">
                          <Group justify="space-between" align="flex-start">
                            <Title order={4}>{note.title}</Title>
                            <Badge variant="light">{note.knowledgeScope}</Badge>
                          </Group>
                          {note.titleNepali && <Text size="sm" c="dimmed">{note.titleNepali}</Text>}
                          <Text size="sm" lineClamp={3}>{note.summary}</Text>
                          {note.summaryNepali && <Text size="sm" c="dimmed" lineClamp={2}>{note.summaryNepali}</Text>}
                          <Text size="xs" c="dimmed">{note.sections?.length ?? 0} learning sections</Text>
                          <Button variant="light" onClick={() => navigate('/gk-notes')}>Read learning notes</Button>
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
      <Stack gap="xl">
        <Group justify="space-between" align="flex-start">
          <div>
            <Text c="dimmed" size="sm">PARENT PORTAL</Text>
            <Title order={2}>Family dashboard</Title>
            <Text c="dimmed" mt={4}>
              {parentDashboard?.parent.displayName
                ? `Welcome, ${parentDashboard.parent.displayName}. View the children linked to your account.`
                : 'View the children linked to your parent account.'}
            </Text>
          </div>
          <Button variant="default" onClick={() => void signOutParent()}>Sign out</Button>
        </Group>

        {parentLoading ? (
          <Card withBorder radius="md"><Text c="dimmed">Loading your linked children…</Text></Card>
        ) : parentDashboard ? (
          <>
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              <Card withBorder radius="md">
                <Text size="sm" c="dimmed">Linked children</Text>
                <Title order={2}>{parentDashboard.summary.linkedChildren}</Title>
              </Card>
              <Card withBorder radius="md">
                <Text size="sm" c="dimmed">Account</Text>
                <Title order={4}>{parentDashboard.parent.displayName || 'Parent account'}</Title>
                <Text size="xs" c="dimmed">{parentDashboard.parent.phoneNumber || parentDashboard.parent.email || 'Contact details not provided'}</Text>
              </Card>
              <Card withBorder radius="md">
                <Text size="sm" c="dimmed">Portal access</Text>
                <Title order={4}>Active</Title>
                <Text size="xs" c="dimmed">Showing active parent-student links only.</Text>
              </Card>
            </SimpleGrid>

            <section>
              <Group justify="space-between" mb="sm">
                <Title order={3}>My children</Title>
                <Badge variant="light">{parentDashboard.children.length} linked</Badge>
              </Group>
              {parentDashboard.children.length === 0 ? (
                <Card withBorder radius="md">
                  <Text fw={600}>No children linked yet</Text>
                  <Text c="dimmed" size="sm" mt={4}>Please contact your school administrator to link your child to this account.</Text>
                </Card>
              ) : (
                <SimpleGrid cols={{ base: 1, md: 2 }}>
                  {parentDashboard.children.map((child) => (
                    <Card key={child.id} withBorder radius="md">
                      <Stack gap="sm">
                        <Group justify="space-between" align="flex-start">
                          <div>
                            <Title order={4}>{child.name}</Title>
                            {child.nameNepali && <Text size="sm" c="dimmed">{child.nameNepali}</Text>}
                          </div>
                          <Badge color={child.status === 'active' ? 'green' : 'gray'}>{child.status}</Badge>
                        </Group>
                        <Group gap="xs">
                          <Badge variant="outline">{child.class ? [child.class.name, child.class.section].filter(Boolean).join(' · ') : 'Class not assigned'}</Badge>
                          {child.rollNumber !== null && <Badge variant="outline">Roll {child.rollNumber}</Badge>}
                          <Badge variant="light">{child.relationship.replaceAll('_', ' ')}</Badge>
                        </Group>
                        <Text size="xs" c="dimmed">Admission no. {child.admissionNumber}</Text>
                        <Divider />
                        <Text size="sm" fw={600}>Your access permissions</Text>
                        <Group gap="xs">
                          <Badge color={child.permissions.canViewAttendance ? 'green' : 'gray'} variant="light">
                            Attendance {child.permissions.canViewAttendance ? 'available' : 'restricted'}
                          </Badge>
                          <Badge color={child.permissions.canViewResults ? 'green' : 'gray'} variant="light">
                            Results {child.permissions.canViewResults ? 'available' : 'restricted'}
                          </Badge>
                          <Badge color={child.permissions.canReceiveNotifications ? 'green' : 'gray'} variant="light">
                            Notifications {child.permissions.canReceiveNotifications ? 'on' : 'off'}
                          </Badge>
                        </Group>
                      </Stack>
                    </Card>
                  ))}
                </SimpleGrid>
              )}
            </section>
          </>
        ) : (
          <Card withBorder radius="md">
            <Text fw={600}>Family dashboard is temporarily unavailable</Text>
            <Text c="dimmed" size="sm" mt={4}>Refresh the page or contact your school administrator if this continues.</Text>
            <Button mt="md" variant="light" onClick={() => window.location.reload()}>Retry</Button>
          </Card>
        )}
      </Stack>
    </div>
  );
}
