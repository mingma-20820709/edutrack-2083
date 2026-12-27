import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Group, SimpleGrid, Skeleton, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconBook, IconClipboardCheck, IconPlayerPlay, IconSettings, IconTrophy, IconUsersGroup } from '@tabler/icons-react';
import api from '../../lib/api';
import { SelectionManagementPage } from './SelectionManagementPage';
import { LiveQuizPage } from './LiveQuizPage';
import { QuizResultsPage } from './QuizResultsPage';
import { QuizSettingsPage } from './QuizSettingsPage';
import { QuizRoundsPage } from './QuizRoundsPage';
import { QuizQuestionsPage } from './QuizQuestionsPage';
import { QuizParticipantsPage } from './QuizParticipantsPage';
import { QuizReviewPage } from './QuizReviewPage';

type QuizData = {
  _id: string; title: string; description?: string; status: string; programmeType?: string;
  participationMode?: string; questions?: Array<unknown>; totalMarks?: number; durationMinutes?: number;
  rounds?: Array<{ _id?: string; name: string; status?: string; questionCount?: number }>;
  participants?: Array<unknown>; attemptCount?: number; selectionDate?: string;
};
type Context = { quiz: QuizData | null };

const pages: Record<string, { title: string; description: string; icon: typeof IconSettings; next: string; action: string }> = {
  dashboard: { title: 'Quiz overview', description: 'Track setup progress and jump directly to the next task.', icon: IconTrophy, next: 'settings', action: 'Configure quiz settings' },
  settings: { title: 'Quiz settings', description: 'Define the competition structure, stages, participation and qualification limits.', icon: IconSettings, next: 'rounds', action: 'Continue to rounds' },
  rounds: { title: 'Round setup', description: 'Create the rounds and define each round’s format, rules, scoring and timing.', icon: IconTrophy, next: 'questions', action: 'Continue to questions' },
  questions: { title: 'Question setup', description: 'Build the question pool and allocate main and reserve questions to each round.', icon: IconBook, next: 'participants', action: 'Continue to players & teams' },
  participants: { title: 'Players & teams', description: 'Review eligible students, select participants and organize groups, houses and captains.', icon: IconUsersGroup, next: 'selection', action: 'Continue to selection' },
  selection: { title: 'Selection management', description: 'Run the online or paper selection test, record marks and confirm the qualified roster.', icon: IconClipboardCheck, next: 'review', action: 'Review competition' },
  review: { title: 'Review & publish', description: 'Check the quiz configuration before publishing it to participants.', icon: IconClipboardCheck, next: 'live', action: 'Open live quiz' },
  live: { title: 'Live quiz', description: 'Host the competition, control rounds and manage live answers.', icon: IconPlayerPlay, next: 'results', action: 'View results' },
  results: { title: 'Results & reports', description: 'Review attempts, scores, rankings and competition reports.', icon: IconTrophy, next: 'dashboard', action: 'Back to overview' },
};

export function QuizWorkspacePage() {
  const { quizId = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { quiz: layoutQuiz } = useOutletContext<Context>();
  const [quiz, setQuiz] = useState<QuizData | null>(layoutQuiz);
  const [loading, setLoading] = useState(true);
  const pathParts = location.pathname.split('/').filter(Boolean);
  const section = pathParts.at(-1) === quizId ? 'dashboard' : (pathParts.at(-1) || 'dashboard');
  const config = pages[section] || pages.dashboard;
  const Icon = config.icon;

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get<QuizData>(`/quiz/quizzes/${quizId}`)
      .then(({ data }) => { if (active) setQuiz(data); })
      .catch(() => { if (active) setQuiz(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [quizId]);

  if (loading) return <Stack gap="lg"><Skeleton height={38} width="40%"/><Skeleton height={120}/><SimpleGrid cols={{ base: 1, sm: 3 }}><Skeleton height={100}/><Skeleton height={100}/><Skeleton height={100}/></SimpleGrid></Stack>;
  if (!quiz) return <Alert color="red" title="Quiz unavailable">This quiz could not be loaded. Return to the quiz list and check your access.</Alert>;

  if (section === 'settings') return <QuizSettingsPage />;
  if (section === 'rounds') return <QuizRoundsPage />;
  if (section === 'questions') return <QuizQuestionsPage />;
  if (section === 'participants') return <QuizParticipantsPage />;
  if (section === 'selection') return <SelectionManagementPage />;
  if (section === 'review') return <QuizReviewPage />;
  if (section === 'live') return <LiveQuizPage />;
  if (section === 'results') return <QuizResultsPage />;

  const count = (quiz.questions || []).length;
  const rounds = quiz.rounds || [];
  const participants = quiz.participants?.length || quiz.attemptCount || 0;
  const go = (path: string) => navigate(`/quiz-workspace/${quizId}/${path}`);

  return (
    <Stack gap="xl">
      <Group justify="space-between" align="flex-start">
        <div><Text size="xs" c="dimmed" fw={700} tt="uppercase" lts={1}>QUIZ MANAGEMENT</Text><Title order={2} mt={4}>{config.title}</Title><Text c="dimmed" mt={6}>{config.description}</Text></div>
        <Badge size="lg" variant="light" color={quiz.status === 'live' ? 'green' : 'indigo'} tt="capitalize">{quiz.status}</Badge>
      </Group>
      {section === 'dashboard' ? <>
        <Card withBorder radius="lg" p="lg">
          <Group justify="space-between" align="flex-start"><div><Title order={3}>{quiz.title}</Title><Text c="dimmed" mt={4}>{quiz.description || 'No description added yet.'}</Text></div><ThemeIcon size={48} radius="lg" color="indigo" variant="light"><Icon size={25}/></ThemeIcon></Group>
          <Group gap="xs" mt="md"><Badge variant="light">{(quiz.programmeType || 'Quiz').replaceAll('_', ' ')}</Badge><Badge variant="light" color="violet">{quiz.participationMode || 'individual'}</Badge></Group>
        </Card>
        <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing="md">
          {[{ label: 'Rounds configured', value: rounds.length, icon: IconTrophy }, { label: 'Questions added', value: count, icon: IconBook }, { label: 'Participants', value: participants, icon: IconUsersGroup }, { label: 'Total marks', value: quiz.totalMarks ?? 0, icon: IconClipboardCheck }].map((item) => { const StatIcon = item.icon; return <Card key={item.label} withBorder radius="lg" p="md"><Group justify="space-between"><Text size="sm" c="dimmed">{item.label}</Text><ThemeIcon variant="light" color="indigo"><StatIcon size={18}/></ThemeIcon></Group><Title order={2} mt="sm">{item.value}</Title></Card>; })}
        </SimpleGrid>
        <Card withBorder radius="lg" p="lg">
          <Title order={4}>Setup checklist</Title>
          <Stack gap="sm" mt="md">
            {[{ label: 'Competition settings', done: Boolean(quiz.programmeType && quiz.participationMode), path: 'settings' }, { label: 'At least one round', done: rounds.length > 0, path: 'rounds' }, { label: 'Question pool', done: count > 0, path: 'questions' }, { label: 'Participants', done: participants > 0, path: 'participants' }].map((item) => <Group key={item.label} justify="space-between"><Group gap="sm"><Badge color={item.done ? 'green' : 'gray'} variant="light">{item.done ? 'Ready' : 'Pending'}</Badge><Text fw={500}>{item.label}</Text></Group><Button size="xs" variant="subtle" onClick={() => go(item.path)}>Open</Button></Group>)}
          </Stack>
        </Card>
      </> : <Card withBorder radius="lg" p="xl">
        <ThemeIcon size={54} radius="lg" variant="light" color="indigo"><Icon size={28}/></ThemeIcon>
        <Title order={3} mt="md">{config.title}</Title><Text c="dimmed" mt="xs" maw={680}>{config.description}</Text>
        {section === 'rounds' && <Stack mt="lg" gap="xs">{rounds.length ? rounds.map((round, index) => <Card key={round._id || index} withBorder padding="sm"><Group justify="space-between"><Text fw={600}>{index + 1}. {round.name}</Text><Badge variant="light">{round.questionCount ?? 0} questions</Badge></Group></Card>) : <Text size="sm" c="dimmed">No rounds configured yet.</Text>}</Stack>}
        <Alert mt="lg" color="blue" title="Workspace section created">This page is now separated from the school navigation. The next implementation pass will move the existing setup workflows into this dedicated page without losing their current API behavior.</Alert>
        <Group mt="lg"><Button onClick={() => go(config.next)}>{config.action}</Button>{section === 'selection' && <Button variant="light" onClick={() => navigate(`/quiz/selections/${quizId}`)}>Open existing selection manager</Button>}{section === 'live' && <Button variant="light" onClick={() => navigate(`/quiz/live/${quizId}`)}>Open live console</Button>}{section === 'results' && <Button variant="light" onClick={() => navigate(`/quiz/results/${quizId}`)}>Open results page</Button>}</Group>
      </Card>}
    </Stack>
  );
}
