import { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation, Outlet } from 'react-router-dom';
import { AppShell, Badge, Box, Button, Divider, Group, ScrollArea, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconArrowLeft, IconBook, IconChartBar, IconClipboardCheck, IconHome2, IconSettings, IconShieldCheck, IconUsersGroup, IconTrophy, IconPlayerPlay, IconCheck } from '@tabler/icons-react';
import api from '../lib/api';
import { getQuizWorkspaceSaved } from '../lib/quizWorkspace';

const links = [
  { label: 'Dashboard', path: 'dashboard', icon: IconHome2 },
  { label: 'Settings', path: 'settings', icon: IconSettings },
  { label: 'Rounds', path: 'rounds', icon: IconTrophy },
  { label: 'Questions', path: 'questions', icon: IconBook },
  { label: 'Players & teams', path: 'participants', icon: IconUsersGroup },
  { label: 'Selection management', path: 'selection', icon: IconClipboardCheck },
  { label: 'Review & publish', path: 'review', icon: IconShieldCheck },
  { label: 'Live quiz', path: 'live', icon: IconPlayerPlay },
  { label: 'Results & reports', path: 'results', icon: IconChartBar },
];

type WorkspaceQuiz = {
  _id: string; title: string; status: string; programmeType?: string; participationMode?: string;
  questionSource?: string; purpose?: string; noOfRounds?: number; candidateStudentIds?: string[];
  eventGroups?: Array<{ studentIds?: string[] }>; eventHouses?: Array<{ studentIds?: string[] }>;
  questions?: Array<unknown>; totalQuestionCount?: number; approvalStatus?: string;
  selectionDate?: string; finalCompetitionDate?: string; startedAt?: string; endedAt?: string;
  selectionAssessment?: { mode?: string; questionPool?: unknown[]; studentIds?: string[]; variantQuestionIds?: string[][]; paperResults?: unknown[]; qualifiedStudentIds?: string[] };
};
type WorkspaceRound = { questionIds?: string[]; questionQuizId?: string; reserveQuestionIds?: string[] };

export function QuizWorkspaceLayout() {
  const { quizId = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState<WorkspaceQuiz | null>(null);
  const [workspaceRounds, setWorkspaceRounds] = useState<WorkspaceRound[]>([]);

  useEffect(() => {
    setSavedSections(getQuizWorkspaceSaved(quizId));
    const onSaved = (event: Event) => {
      const detail = (event as CustomEvent<{ quizId: string; saved: string[] }>).detail;
      if (detail?.quizId === quizId) setSavedSections(detail.saved || []);
    };
    window.addEventListener('quiz-workspace-saved', onSaved);
    return () => window.removeEventListener('quiz-workspace-saved', onSaved);
  }, [quizId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<WorkspaceQuiz>(`/quiz/quizzes/${quizId}`),
      api.get<WorkspaceRound[]>(`/quiz/quizzes/${quizId}/rounds`).catch(() => ({ data: [] as WorkspaceRound[] })),
    ])
      .then(([quizResponse, roundsResponse]) => {
        if (!active) return;
        setQuiz(quizResponse.data);
        setWorkspaceRounds(roundsResponse.data || []);
      })
      .catch(() => { if (active) { setQuiz(null); setWorkspaceRounds([]); } });
    return () => { active = false; };
  }, [quizId]);

  return (
    <AppShell padding={0} header={{ height: 72 }} navbar={{ width: 264, breakpoint: 'sm' }} className="quiz-workspace-shell">
      <AppShell.Header>
        <Group h="100%" px="lg" justify="space-between" wrap="nowrap" style={{ borderBottom: '1px solid var(--mantine-color-default-border)', background: 'var(--mantine-color-body)' }}>
          <Group gap="sm" wrap="nowrap">
            <ThemeIcon size={40} radius="md" variant="light" color="indigo"><IconTrophy size={22}/></ThemeIcon>
            <Box>
              <Text size="xs" c="dimmed" fw={700} tt="uppercase" lts={1}>Quiz workspace</Text>
              <Title order={4} lineClamp={1}>{quiz?.title || 'Loading quiz…'}</Title>
            </Box>
          </Group>
          <Group gap="sm">
            {quiz && <Badge variant="light" color={quiz.status === 'live' ? 'green' : 'indigo'} tt="capitalize">{quiz.status}</Badge>}
            <Button variant="light" color="gray" leftSection={<IconArrowLeft size={16}/>} onClick={() => navigate('/quiz/manage')}>All quizzes</Button>
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="md" style={{ background: 'var(--mantine-color-body)', borderRight: '1px solid var(--mantine-color-default-border)' }}>
        <Stack gap={6}>
          <Text size="xs" fw={700} c="dimmed" tt="uppercase" lts={1} px="sm" mb={4}>Manage this quiz</Text>
          {links.map((item) => {
            const active = location.pathname.endsWith('/' + item.path);
            const Icon = item.icon;
            return <Button key={item.path} variant="subtle" color="gray" className={`quiz-workspace-link${active ? ' is-active' : ''}`} justify="flex-start" fullWidth leftSection={<Icon size={18}/>} onClick={() => navigate(`/quiz-workspace/${quizId}/${item.path}`)}><Group gap="xs" justify="space-between" wrap="nowrap" w="100%"><Text>{item.label}</Text>{completedSections.has(item.path) && <ThemeIcon size={20} radius="xl" color="green" variant="light" title="Saved"><IconCheck size={13}/></ThemeIcon>}</Group></Button>;
          })}
        </Stack>
        <Box style={{ flex: 1 }}/>
        <Divider my="sm"/>
        <Text size="xs" c="dimmed" px="sm">A green check means this section has saved data or is configured. Changes here apply only to this quiz.</Text>
      </AppShell.Navbar>
      <AppShell.Main style={{ minHeight: '100vh', background: 'var(--mantine-color-body)' }}>
        <ScrollArea h="calc(100vh - 72px)" type="auto">
          <Box p={{ base: 'md', md: 28 }} maw={1440} mx="auto">
            <Outlet context={{ quiz }} />
          </Box>
        </ScrollArea>
      </AppShell.Main>
    </AppShell>
  );
}mport { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation, Outlet } from 'react-router-dom';
import { AppShell, Badge, Box, Button, Divider, Group, ScrollArea, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconArrowLeft, IconBook, IconChartBar, IconClipboardCheck, IconHome2, IconSettings, IconShieldCheck, IconUsersGroup, IconTrophy, IconPlayerPlay, IconCheck } from '@tabler/icons-react';
import api from '../lib/api';
import { getQuizWorkspaceSaved } from '../lib/quizWorkspace';

const links = [
  { label: 'Dashboard', path: 'dashboard', icon: IconHome2 },
  { label: 'Settings', path: 'settings', icon: IconSettings },
  { label: 'Rounds', path: 'rounds', icon: IconTrophy },
  { label: 'Questions', path: 'questions', icon: IconBook },
  { label: 'Players & teams', path: 'participants', icon: IconUsersGroup },
  { label: 'Selection management', path: 'selection', icon: IconClipboardCheck },
  { label: 'Review & publish', path: 'review', icon: IconShieldCheck },
  { label: 'Live quiz', path: 'live', icon: IconPlayerPlay },
  { label: 'Results & reports', path: 'results', icon: IconChartBar },
];

type WorkspaceQuiz = {
  _id: string; title: string; status: string; programmeType?: string; participationMode?: string;
  questionSource?: string; purpose?: string; noOfRounds?: number; candidateStudentIds?: string[];
  eventGroups?: Array<{ studentIds?: string[] }>; eventHouses?: Array<{ studentIds?: string[] }>;
  questions?: Array<unknown>; totalQuestionCount?: number; approvalStatus?: string;
  selectionDate?: string; finalCompetitionDate?: string; startedAt?: string; endedAt?: string;
  selectionAssessment?: { mode?: string; questionPool?: unknown[]; studentIds?: string[]; variantQuestionIds?: string[][]; paperResults?: unknown[]; qualifiedStudentIds?: string[] };
};
type WorkspaceRound = { questionIds?: string[]; questionQuizId?: string; reserveQuestionIds?: string[] };

export function QuizWorkspaceLayout() {
  const { quizId = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState<WorkspaceQuiz | null>(null);
  const [workspaceRounds, setWorkspaceRounds] = useState<WorkspaceRound[]>([]);

  useEffect(() => {
    setSavedSections(getQuizWorkspaceSaved(quizId));
    const onSaved = (event: Event) => {
      const detail = (event as CustomEvent<{ quizId: string; saved: string[] }>).detail;
      if (detail?.quizId === quizId) setSavedSections(detail.saved || []);
    };
    window.addEventListener('quiz-workspace-saved', onSaved);
    return () => window.removeEventListener('quiz-workspace-saved', onSaved);
  }, [quizId]);

  useEffect(() => {
    let active = true;
    api.get<WorkspaceQuiz>(`/quiz/quizzes/${quizId}`)
      .then(({ data }) => { if (active) setQuiz(data); })
      .catch(() => { if (active) setQuiz(null); });
    return () => { active = false; };
  }, [quizId]);

  return (
    <AppShell padding={0} header={{ height: 72 }} navbar={{ width: 264, breakpoint: 'sm' }} className="quiz-workspace-shell">
      <AppShell.Header>
        <Group h="100%" px="lg" justify="space-between" wrap="nowrap" style={{ borderBottom: '1px solid var(--mantine-color-default-border)', background: 'var(--mantine-color-body)' }}>
          <Group gap="sm" wrap="nowrap">
            <ThemeIcon size={40} radius="md" variant="light" color="indigo"><IconTrophy size={22}/></ThemeIcon>
            <Box>
              <Text size="xs" c="dimmed" fw={700} tt="uppercase" lts={1}>Quiz workspace</Text>
              <Title order={4} lineClamp={1}>{quiz?.title || 'Loading quiz…'}</Title>
            </Box>
          </Group>
          <Group gap="sm">
            {quiz && <Badge variant="light" color={quiz.status === 'live' ? 'green' : 'indigo'} tt="capitalize">{quiz.status}</Badge>}
            <Button variant="light" color="gray" leftSection={<IconArrowLeft size={16}/>} onClick={() => navigate('/quiz/manage')}>All quizzes</Button>
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="md" style={{ background: 'var(--mantine-color-body)', borderRight: '1px solid var(--mantine-color-default-border)' }}>
        <Stack gap={6}>
          <Text size="xs" fw={700} c="dimmed" tt="uppercase" lts={1} px="sm" mb={4}>Manage this quiz</Text>
          {links.map((item) => {
            const active = location.pathname.endsWith('/' + item.path);
            const Icon = item.icon;
            return <Button key={item.path} variant={active ? 'light' : 'subtle'} color={active ? 'indigo' : 'gray'} justify="flex-start" fullWidth leftSection={<Icon size={18}/>} onClick={() => navigate(`/quiz-workspace/${quizId}/${item.path}`)}><Group gap="xs" justify="space-between" wrap="nowrap" w="100%"><Text>{item.label}</Text>{savedSections.includes(item.path) && <ThemeIcon size={20} radius="xl" color="green" variant="light" title="Saved"><IconCheck size={13}/></ThemeIcon>}</Group></Button>;
          })}
        </Stack>
        <Box style={{ flex: 1 }}/>
        <Divider my="sm"/>
        <Text size="xs" c="dimmed" px="sm">A green check means this section has saved successfully. Changes here apply only to this quiz.</Text>
      </AppShell.Navbar>
      <AppShell.Main style={{ minHeight: '100vh', background: 'var(--mantine-color-body)' }}>
        <ScrollArea h="calc(100vh - 72px)" type="auto">
          <Box p={{ base: 'md', md: 28 }} maw={1440} mx="auto">
            <Outlet context={{ quiz }} />
          </Box>
        </ScrollArea>
      </AppShell.Main>
    </AppShell>
  );
}
