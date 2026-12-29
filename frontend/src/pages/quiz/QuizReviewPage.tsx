import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Divider, Group, Progress, SimpleGrid, Skeleton, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconAlertCircle, IconArrowRight, IconBook, IconCheck, IconClipboardCheck, IconSettings, IconShieldCheck, IconTrophy, IconUsersGroup } from '@tabler/icons-react';
import api from '../../lib/api';

type Quiz = {
  _id: string;
  title: string;
  description?: string;
  status: string;
  approvalStatus?: string;
  programmeType?: string;
  purpose?: string;
  participationMode?: string;
  questionSource?: string;
  noOfRounds?: number;
  questions?: Array<{ questionId?: string }>;
  candidateStudentIds?: string[];
  participantCount?: number;
  groupCount?: number;
  membersPerGroup?: number;
  selectionDate?: string;
  finalCompetitionDate?: string;
  className?: string;
  section?: string;
  subject?: string;
  timetableSlot?: { dayOfWeek?: string; periodNumber?: number; startTime?: string; endTime?: string; subjectName?: string };
};

type Round = {
  _id: string;
  name: string;
  order: number;
  status?: string;
  questionCount?: number;
  questionIds?: string[];
  reserveQuestionIds?: string[];
  questionQuizId?: string | { _id?: string; title?: string };
};

type Check = { label: string; detail: string; done: boolean; path: string; icon: typeof IconSettings };

export function QuizReviewPage() {
  const { quizId = '' } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.get<Quiz>(`/quiz/quizzes/${quizId}`),
      api.get<Round[]>(`/quiz/quizzes/${quizId}/rounds`),
    ]).then(([quizResponse, roundsResponse]) => {
      if (!active) return;
      setQuiz(quizResponse.data);
      setRounds(Array.isArray(roundsResponse.data) ? roundsResponse.data : []);
    }).catch((err) => {
      if (active) setError(err?.response?.data?.message || 'Unable to load the quiz review. Please retry.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [quizId]);

  const checks = useMemo<Check[]>(() => {
    if (!quiz) return [];
    const expectedRounds = Math.max(1, Number(quiz.noOfRounds || 1));
    const configuredRounds = rounds.filter((round) => round.status !== 'cancelled');
    const allocatedRounds = configuredRounds.filter((round) =>
      Boolean(round.questionIds?.length || round.questionQuizId),
    );
    const directQuestions = quiz.questions?.length || 0;
    const individual = (quiz.participationMode || 'individual') === 'individual';
    const rosterCount = quiz.candidateStudentIds?.length || 0;
    const hasTeamSetup = Boolean(quiz.groupCount || quiz.membersPerGroup || (quiz as any).houseIds?.length || (quiz as any).groupIds?.length);
    const hasParticipants = individual ? rosterCount > 0 : hasTeamSetup || Number(quiz.participantCount || 0) > 0;
    const selectionConfigured = Boolean(quiz.selectionDate || quiz.finalCompetitionDate);
    return [
      { label: 'Quiz information', detail: quiz.title?.trim() ? 'Title is set' : 'Add a quiz title in Settings', done: Boolean(quiz.title?.trim()), path: 'settings', icon: IconSettings },
      { label: 'Competition structure', detail: configuredRounds.length === expectedRounds ? `${configuredRounds.length} of ${expectedRounds} rounds configured` : `Expected ${expectedRounds} rounds; ${configuredRounds.length} configured`, done: configuredRounds.length === expectedRounds, path: 'rounds', icon: IconTrophy },
      { label: 'Question allocation', detail: directQuestions ? `${directQuestions} programme questions added` : allocatedRounds.length ? `Questions assigned to ${allocatedRounds.length} round(s)` : 'Add questions and allocate them to rounds', done: directQuestions > 0 || allocatedRounds.length === configuredRounds.length && configuredRounds.length > 0, path: 'questions', icon: IconBook },
      { label: 'Players and teams', detail: hasParticipants ? (individual ? `${rosterCount} student(s) shortlisted` : 'Team / group participation configured') : 'Select eligible students or configure teams / houses', done: hasParticipants, path: 'participants', icon: IconUsersGroup },
      { label: 'Competition stages', detail: selectionConfigured ? 'Selection and final stage dates are configured' : 'Direct final round', done: true, path: 'settings', icon: IconClipboardCheck },
    ];
  }, [quiz, rounds]);

  if (loading) return <Stack gap="lg"><Skeleton height={40} width="45%"/><Skeleton height={150}/><Skeleton height={220}/></Stack>;
  if (error || !quiz) return <Alert color="red" title="Review unavailable" icon={<IconAlertCircle size={18}/>}>{error || 'Quiz not found.'}</Alert>;

  const complete = checks.filter((item) => item.done).length;
  const percent = Math.round((complete / Math.max(1, checks.length)) * 100);
  const canContinue = checks.every((item) => item.done) && quiz.status !== 'completed' && quiz.status !== 'cancelled';

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={2}>Review & publish</Title>
          <Text c="dimmed" mt={4}>Check the complete competition setup before moving into the live host workflow.</Text>
        </div>
        <Badge size="lg" variant="light" color={canContinue ? 'green' : 'orange'}>{canContinue ? 'Setup complete' : 'Needs attention'}</Badge>
      </Group>

      <Card withBorder radius="lg" p="lg">
        <Group justify="space-between" align="flex-start">
          <div>
            <Text size="xs" fw={700} c="dimmed" tt="uppercase" lts={1}>COMPETITION</Text>
            <Title order={3} mt={4}>{quiz.title}</Title>
            <Text c="dimmed" size="sm" mt={4}>{quiz.description || 'No description provided.'}</Text>
            <Group gap="xs" mt="sm">
              <Badge variant="light">{(quiz.programmeType || 'Quiz').replaceAll('_', ' ')}</Badge>
              <Badge variant="light" color="violet">{(quiz.participationMode || 'individual').replaceAll('_', ' ')}</Badge>
              <Badge variant="outline" tt="capitalize">{quiz.status}</Badge>
            </Group>
          </div>
          <ThemeIcon size={52} radius="lg" variant="light" color="indigo"><IconShieldCheck size={28}/></ThemeIcon>
        </Group>
        <Divider my="lg"/>
        <SimpleGrid cols={{ base: 2, sm: 4 }}>
          <div><Text size="xs" c="dimmed">Rounds</Text><Title order={3}>{rounds.length}</Title></div>
          <div><Text size="xs" c="dimmed">Programme questions</Text><Title order={3}>{quiz.questions?.length || 0}</Title></div>
          <div><Text size="xs" c="dimmed">Shortlisted students</Text><Title order={3}>{quiz.candidateStudentIds?.length || 0}</Title></div>
          <div><Text size="xs" c="dimmed">Approval</Text><Title order={4} tt="capitalize">{quiz.approvalStatus || 'Pending'}</Title></div>
        </SimpleGrid>
      </Card>

      <Card withBorder radius="lg" p="lg">
        <Group justify="space-between" mb="xs">
          <Title order={4}>Readiness checklist</Title>
          <Text fw={700} size="sm" style={{ fontVariantNumeric: "tabular-nums" }}>{complete}/{checks.length}</Text>
        </Group>
        <Progress value={percent} radius="xl" size="sm" color={percent === 100 ? 'green' : 'indigo'} mb="md"/>
        <Stack gap="md">
          {checks.map((item) => {
            const ItemIcon = item.icon;
            return <Group key={item.label} align="flex-start" wrap="nowrap">
              <ThemeIcon size={34} radius="md" color={item.done ? 'green' : 'orange'} variant="light"><ItemIcon size={18}/></ThemeIcon>
              <Stack gap={2} style={{ flex: 1 }}>
                <Group gap="xs"><Text fw={600}>{item.label}</Text><Badge size="xs" color={item.done ? 'green' : 'orange'} variant="light">{item.done ? 'Ready' : 'Action needed'}</Badge></Group>
                <Text size="sm" c="dimmed">{item.detail}</Text>
              </Stack>
              {!item.done && <Button size="xs" variant="subtle" rightSection={<IconArrowRight size={14}/>} onClick={() => navigate(`/quiz-workspace/${quizId}/${item.path}`)}>Fix</Button>}
              {item.done && <ThemeIcon size={24} radius="xl" color="green" variant="light"><IconCheck size={15}/></ThemeIcon>}
            </Group>;
          })}
        </Stack>
      </Card>

      <Card withBorder radius="lg" p="lg">
        <Title order={4}>Round-by-round review</Title>
        {rounds.length ? <Stack gap="sm" mt="md">{rounds.map((round, index) => {
          const assigned = Boolean(round.questionIds?.length || round.questionQuizId);
          const sourceTitle = typeof round.questionQuizId === 'object' ? round.questionQuizId.title : undefined;
          return <Group key={round._id} justify="space-between" wrap="nowrap" p="sm" style={{ border: '1px solid var(--mantine-color-default-border)', borderRadius: 'var(--mantine-radius-md)' }}>
            <div><Text fw={600}>{index + 1}. {round.name}</Text><Text size="xs" c="dimmed">{sourceTitle || (round.questionIds?.length ? `${round.questionIds.length} question(s) assigned` : 'No round-specific questions assigned')}</Text></div>
            <Badge color={assigned ? 'green' : 'orange'} variant="light">{assigned ? 'Questions ready' : 'Needs questions'}</Badge>
          </Group>;
        })}</Stack> : <Alert mt="md" color="orange">No rounds have been configured yet.</Alert>}
      </Card>

      {!canContinue && <Alert color="orange" icon={<IconAlertCircle size={18}/>} title="Complete the pending setup first">Use the Fix links above to complete the required sections. This review does not automatically publish or start the quiz.</Alert>}
      {canContinue && <Alert color="green" icon={<IconCheck size={18}/>} title="Ready for the live workflow">The required setup checks are complete. You can proceed to the live quiz workspace when the competition is scheduled to begin.</Alert>}
      <Group justify="space-between">
        <Button variant="light" color="gray" onClick={() => navigate(`/quiz-workspace/${quizId}/dashboard`)}>Back to overview</Button>
        <Button disabled={!canContinue} rightSection={<IconArrowRight size={16}/>} onClick={() => navigate(`/quiz-workspace/${quizId}/live`)}>Continue to live quiz</Button>
      </Group>
    </Stack>
  );
}
