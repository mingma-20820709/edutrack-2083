import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Grid,
  Group,
  Modal,
  NumberInput,
  Progress,
  Radio,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconEye,
  IconFlag,
  IconPlayerPause,
  IconPlayerPlay,
  IconTrophy,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../../lib/api';
import { useAuth } from '../../lib/useAuth';
import type { House, QuizAttempt, QuizQuestionSnapshot } from '../../types';

type LiveTeamMember = {
  _id: string;
  name: string;
  admissionNumber?: string;
  profileImage?: string;
  isCaptain: boolean;
};

type LiveTeamRoster = {
  members: LiveTeamMember[];
  captain: LiveTeamMember | null;
};

type LiveState = {
  quizId: string;
  title: string;
  requiresSelectionPin?: boolean;
  selectionPinAvailable?: boolean;
  activeRoundName?: string | null;
  activeRoundOrder?: number;
  activeRoundQualificationMarks?: number;
  hasNextRound?: boolean;
  hasReserveQuestions?: boolean;
  reserveQuestionsRemaining?: number;
  programmeType: string;
  participationMode: string;
  rotationType?: 'unidirectional' | 'bidirectional';
  roundFormat?: string;
  questionFormat?: string;
  answerMode?: string;
  questionCategoryMode?: 'category_based' | 'mixed';
  questionCategories?: string[];
  roundQuestionLimit?: number;
  roundTimeLimitSeconds?: number;
  activeParticipantIndex?: number;
  activeParticipant?: ({ attemptId: string; participantName: string; participantType: string } & LiveTeamRoster) | null;
  liveDeliveryMode: 'self_paced' | 'host_controlled';
  status: string;
  totalQuestions: number;
  totalMarks: number;
  passPoints?: number;
  allowPass?: boolean;
  maxPassesPerQuestion?: number;
  currentQuestionPassCount?: number;
  audiencePending?: boolean;
  audienceAnswer?: string;
  audienceIsCorrect?: boolean;
  audiencePointsAwarded?: number;
  audiencePoints?: number;
  audienceAnswerSeconds?: number;
  allowAudienceFallback?: boolean;
  passCycleCount?: number;
  passCycleTotal?: number;
  buzzedAttemptId?: string | null;
  buzzedAt?: string | null;
  durationMinutes: number;
  perQuestionSeconds: number;
  negativeMarkingEnabled: boolean;
  currentQuestionIndex: number;
  revealedAnswer: boolean;
  remainingSeconds: number;
  currentQuestion: QuizQuestionSnapshot | null;
  questions: QuizQuestionSnapshot[];
  participantCount: number;
  myAttempt: QuizAttempt | null;
  standings: Array<{
    _id: string;
    participantName: string;
    participantType: string;
    totalScore: number;
    maxScore: number;
    correctCount: number;
    wrongCount: number;
    passedCount?: number;
    answeredCount: number;
    percentage: number;
    status: string;
    rank: number;
  } & LiveTeamRoster>;
};

function errMsg(err: unknown) {
  if (!axios.isAxiosError(err)) return 'Something went wrong';
  const msg = err.response?.data?.message;
  return Array.isArray(msg) ? msg.join(', ') : typeof msg === 'string' ? msg : err.message;
}

export function LiveQuizPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const inWorkspace = location.pathname.startsWith('/quiz-workspace/');

  const isStaff = !['student', 'parent'].includes(user?.role || '');

  const [state, setState] = useState<LiveState | null>(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(0);
  const [selectionPin, setSelectionPin] = useState('');

  // Participant answer state
  const [activeIdx, setActiveIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [selectedOpts, setSelectedOpts] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [passQuestion, setPassQuestion] = useState(false);
  const [audienceAnswer, setAudienceAnswer] = useState('');
  const [audienceIsCorrect, setAudienceIsCorrect] = useState(false);
  const [audienceSubmitting, setAudienceSubmitting] = useState(false);

  // Host team registration & grading state
  const [houses, setHouses] = useState<House[]>([]);
  const [teamModal, setTeamModal] = useState(false);
  const [teamType, setTeamType] = useState<'team' | 'house'>('team');
  const [teamName, setTeamName] = useState('');
  const [teamHouseId, setTeamHouseId] = useState<string | null>(null);

  // Host team score submission (for stage/buzzer quizzes)
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);
  const [gradeModalAttemptId, setGradeModalAttemptId] = useState<string | null>(null);
  const [gradeQuestionId, setGradeQuestionId] = useState<string | null>(null);
  const [gradeMarks, setGradeMarks] = useState(1);

  const loadState = useCallback(async () => {
    if (!quizId) return;
    try {
      const { data } = await api.get<LiveState>(`/quiz/quizzes/${quizId}/live`);
      setState(data);
      setCountdown(data.remainingSeconds);
      if (isStaff && data.buzzedAttemptId) {
        setSelectedAttemptId(data.buzzedAttemptId);
      } else if (isStaff && data.activeParticipant?.attemptId) {
        setSelectedAttemptId(data.activeParticipant.attemptId);
      }
      if (data.liveDeliveryMode === 'host_controlled') {
        setActiveIdx(data.currentQuestionIndex);
      }
    } catch (error) {
      notifications.show({ title: 'Could not load live quiz', message: errMsg(error), color: 'red' });
    } finally {
      setLoading(false);
    }
  }, [isStaff, quizId]);

  useEffect(() => {
    const initial = window.setTimeout(() => void loadState(), 0);
    const poll = window.setInterval(() => {
      void loadState();
    }, 5000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(poll);
    };
  }, [loadState]);

  useEffect(() => {
    if (isStaff) {
      api.get<House[]>('/houses').then(({ data }) => setHouses(data)).catch(() => {});
    }
  }, [isStaff]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = window.setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [countdown]);

  const hostAction = async (action: 'start' | 'next-question' | 'reveal' | 'pause' | 'complete') => {
    if (!quizId) return;
    try {
      await api.post(`/quiz/quizzes/${quizId}/${action}`);
      await loadState();
      if (action === 'complete') {
        notifications.show({ title: 'Quiz completed & ranked!', message: 'Final leaderboard is ready.', color: 'green' });
        navigate(inWorkspace ? `/quiz-workspace/${quizId}/results` : `/quiz/results/${quizId}`);
      }
    } catch (error) {
      notifications.show({ title: 'Action failed', message: errMsg(error), color: 'red' });
    }
  };

  const pressBuzzer = async () => {
    if (!quizId || !state?.myAttempt?._id) return;
    try {
      await api.post(`/quiz/quizzes/${quizId}/buzz`, { attemptId: state.myAttempt._id });
      await loadState();
      notifications.show({ title: 'Buzzer locked', message: 'You won the first buzz. Wait for the host to recognize your answer.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Buzzer unavailable', message: errMsg(error), color: 'red' });
    }
  };

  const joinAsStudent = async () => {
    if (!quizId) return;
    try {
      await api.post(`/quiz/quizzes/${quizId}/join`, state?.requiresSelectionPin ? { pin: selectionPin.trim() } : {});
      await loadState();
      notifications.show({ title: 'Joined quiz!', message: 'You can now answer the questions.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Could not join quiz', message: errMsg(error), color: 'red' });
    }
  };

  const registerTeam = async () => {
    if (!quizId) return;
    try {
      await api.post(`/quiz/quizzes/${quizId}/join`, {
        participantType: teamType,
        houseId: teamType === 'house' ? teamHouseId || undefined : undefined,
        participantName: teamType === 'team' ? teamName.trim() : undefined,
      });
      setTeamModal(false);
      setTeamName('');
      await loadState();
      notifications.show({ title: 'Participant registered', message: 'Ready for scoring.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Registration failed', message: errMsg(error), color: 'red' });
    }
  };

  const displayedQuestion = state
    ? state.liveDeliveryMode === 'host_controlled'
      ? state.currentQuestion
      : state.questions[activeIdx] || state.currentQuestion
    : null;

  const submitAnswer = async (overrideAttemptId?: string) => {
    if (!quizId || !displayedQuestion) return;
    setSubmitting(true);
    try {
      await api.post(`/quiz/quizzes/${quizId}/submit-answer`, {
        attemptId: overrideAttemptId || state?.myAttempt?._id,
        questionId: displayedQuestion.questionId,
        answer: answerText,
        selectedOptions: passQuestion ? [] : selectedOpts,
        passed: isStaff && passQuestion,
      });
      notifications.show({ title: 'Answer recorded', message: 'Your response was saved.', color: 'teal' });
      setAnswerText('');
      setSelectedOpts([]);
      setPassQuestion(false);
      await loadState();
      if (state && state.liveDeliveryMode === 'self_paced' && activeIdx + 1 < state.questions.length) {
        setActiveIdx((i) => i + 1);
      }
    } catch (error) {
      notifications.show({ title: 'Submit failed', message: errMsg(error), color: 'red' });
    } finally {
      setSubmitting(false);
    }
  };

  const submitAudienceAnswer = async () => {
    if (!quizId || !audienceAnswer.trim()) return;
    setAudienceSubmitting(true);
    try {
      await api.post(`/quiz/quizzes/${quizId}/audience-answer`, {
        answer: audienceAnswer.trim(),
        isCorrect: audienceIsCorrect,
      });
      setAudienceAnswer('');
      setAudienceIsCorrect(false);
      await loadState();
      notifications.show({
        title: 'Audience response recorded',
        message: audienceIsCorrect ? 'Audience points have been recorded separately from contestant scores.' : 'Audience response recorded as incorrect.',
        color: audienceIsCorrect ? 'green' : 'blue',
      });
    } catch (error) {
      notifications.show({ title: 'Audience response failed', message: errMsg(error), color: 'red' });
    } finally {
      setAudienceSubmitting(false);
    }
  };

  const finishAttempt = async () => {
    if (!quizId) return;
    try {
      await api.post(`/quiz/quizzes/${quizId}/finish`, { attemptId: state?.myAttempt?._id });
      notifications.show({ title: 'Quiz submitted!', message: 'Viewing results.', color: 'green' });
      navigate(`/quiz/results/${quizId}`);
    } catch (error) {
      notifications.show({ title: 'Could not submit quiz', message: errMsg(error), color: 'red' });
    }
  };

  const submitManualGrade = async () => {
    if (!quizId || !gradeModalAttemptId || !gradeQuestionId) return;
    try {
      await api.patch(`/quiz/quizzes/${quizId}/attempts/${gradeModalAttemptId}/grade`, {
        grades: [{ questionId: gradeQuestionId, marksAwarded: gradeMarks, isCorrect: gradeMarks > 0 }],
      });
      setGradeModalAttemptId(null);
      await loadState();
      notifications.show({ title: 'Score updated', message: 'Leaderboard recalculated.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Grading failed', message: errMsg(error), color: 'red' });
    }
  };

  if (loading || !state) {
    return <Text c="dimmed">Loading live quiz engine…</Text>;
  }

  const isMultiChoice = displayedQuestion?.type === 'multiple_choice';
  const hasOptions = Boolean(displayedQuestion?.options?.length);
  const activeQuestionNumber =
    (state.liveDeliveryMode === 'host_controlled' ? state.currentQuestionIndex : activeIdx) + 1;

  return (
    <Stack gap="lg" className="quiz-page">
      <Group justify="space-between" align="center">
        <Group>
          <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} onClick={() => navigate('/quiz/manage')}>
            Back
          </Button>
          <div>
            <Group gap="xs">
              <Title order={2}>{state.title}</Title>
              <Badge color={state.status === 'live' ? 'green' : 'indigo'} size="lg">{state.status.toUpperCase()}</Badge>
              {!isStaff && state.myAttempt?.selectionSet !== undefined && <Badge color="violet" variant="light">Your set: {['A', 'B', 'C', 'D'][state.myAttempt.selectionSet] ?? '—'}</Badge>}
            </Group>
            <Text size="xs" c="dimmed">
              Question {activeQuestionNumber} of {state.totalQuestions} · {state.totalMarks} total marks ·{' '}
              {state.negativeMarkingEnabled ? 'Negative marking ON' : 'No negative marking'}
            </Text>
            <Group gap="xs" mt={6} wrap="wrap">
              <Badge size="sm" variant="light">Round: {state.roundFormat?.replaceAll('_', ' ') || 'standard QA'}</Badge>
              <Badge size="sm" variant="light">Question: {state.questionFormat?.replaceAll('_', ' ') || 'mixed'}</Badge>
              <Badge size="sm" variant="light">Answer: {state.answerMode?.replaceAll('_', ' ') || 'direct'}</Badge>
              <Badge size="sm" variant="light">{state.roundQuestionLimit ?? state.totalQuestions} questions</Badge>
              <Badge size="sm" variant="light">{state.roundTimeLimitSeconds ?? state.perQuestionSeconds}s / question</Badge>
              {state.questionCategories?.map((category) => (
                <Badge key={category} size="sm" color="gray" variant="outline">{category.replaceAll('_', ' ')}</Badge>
              ))}
            </Group>
            {state.rotationType && state.liveDeliveryMode === 'host_controlled' && (
              <Group gap="xs" mt={4}>
                <Badge color="indigo" variant="light">
                  {state.rotationType === 'bidirectional' ? 'Bidirectional rotation' : 'Unidirectional rotation'}
                </Badge>
                {state.activeParticipant && (
                  <Badge color="green" variant="filled">Current turn: {state.activeParticipant.participantName}</Badge>
                )}
              </Group>
            )}
          </div>
        </Group>
        <Group>
          <Badge size="lg" variant="light" leftSection={<IconClock size={14} />}>
            {countdown > 0 ? `${countdown}s` : `${state.perQuestionSeconds}s / Q`}
          </Badge>
          <Button variant="light" leftSection={<IconTrophy size={15} />} onClick={() => navigate(`/quiz/results/${quizId}`)}>
            Leaderboard
          </Button>
        </Group>
      </Group>

      <Progress value={(activeQuestionNumber / Math.max(1, state.totalQuestions)) * 100} size="sm" radius="xl" />

      {(state.participationMode === 'group' || state.participationMode === 'house') && state.standings.length > 0 && (
        <Stack gap="sm">
          <Group justify="space-between">
            <Title order={4}>Competition teams</Title>
            <Badge variant="light">{state.standings.length} {state.participationMode === 'house' ? 'houses' : 'groups'}</Badge>
          </Group>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
            {state.standings.map((team) => {
              const isActiveTeam = state.activeParticipant?.attemptId === team._id;
              const captainInitials = team.captain?.name
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0])
                .join('')
                .toUpperCase();
              return (
                <Card
                  key={team._id}
                  withBorder
                  radius="md"
                  padding="sm"
                  style={{
                    borderColor: isActiveTeam ? 'var(--mantine-color-teal-6)' : undefined,
                    borderWidth: isActiveTeam ? 2 : 1,
                  }}
                >
                  <Stack gap="xs">
                    <Group justify="space-between" wrap="nowrap">
                      <Text fw={700} size="sm">{team.participantName}</Text>
                      {isActiveTeam && <Badge color="teal" variant="filled">On turn</Badge>}
                    </Group>
                    <Group justify="space-between" align="center">
                      <Group gap="xs" wrap="nowrap">
                        <Avatar src={team.captain?.profileImage || undefined} radius="xl" size="md">
                          {captainInitials || 'C'}
                        </Avatar>
                        <Stack gap={0}>
                          <Text size="sm" fw={600}>{team.captain?.name || 'Captain not assigned'}</Text>
                          <Text size="xs" c="dimmed">Captain</Text>
                        </Stack>
                      </Group>
                      <Badge variant="light">{team.members.length} members</Badge>
                    </Group>
                    {team.members.length > 0 && (
                      <Group gap={4} wrap="wrap">
                        {team.members.map((member) => (
                          <Badge
                            key={member._id}
                            size="xs"
                            variant="light"
                            color={member.isCaptain ? 'yellow' : 'gray'}
                          >
                            {member.name}{member.isCaptain ? ' · Captain' : ''}
                          </Badge>
                        ))}
                      </Group>
                    )}
                    <Group justify="space-between">
                      <Text size="xs" c="dimmed">Current score</Text>
                      <Badge color="indigo">{team.totalScore} / {team.maxScore}</Badge>
                    </Group>
                  </Stack>
                </Card>
              );
            })}
          </SimpleGrid>
        </Stack>
      )}

      {isStaff && (
        <Card withBorder radius="md" padding="md">
          <Group justify="space-between" wrap="wrap">
            <Group gap="xs">
              {state.status !== 'live' && state.status !== 'completed' && (
                <Button color="green" leftSection={<IconPlayerPlay size={15} />} onClick={() => void hostAction('start')}>
                  {state.status === 'paused' ? 'Resume quiz' : 'Start quiz'}
                </Button>
              )}
              {state.status === 'live' && (
                <>
                  <Button variant="light" leftSection={<IconEye size={15} />} onClick={() => void hostAction('reveal')}>
                    Reveal answer
                  </Button>
                  <Button
                    variant="light"
                    rightSection={<IconArrowRight size={15} />}
                    disabled={state.currentQuestionIndex + 1 >= state.totalQuestions && !state.hasNextRound && !state.hasReserveQuestions}
                    onClick={() => void hostAction('next-question')}
                  >
                    {state.currentQuestionIndex + 1 >= state.totalQuestions && state.hasReserveQuestions ? 'Use reserve question' : state.currentQuestionIndex + 1 >= state.totalQuestions && state.hasNextRound ? 'Next round' : 'Next question'}
                  </Button>
                  <Button variant="subtle" color="yellow" leftSection={<IconPlayerPause size={15} />} onClick={() => void hostAction('pause')}>
                    Pause
                  </Button>
                  <Button color="teal" leftSection={<IconFlag size={15} />} onClick={() => void hostAction('complete')}>
                    Finish & finalize ranks
                  </Button>
                </>
              )}
            </Group>
            <Button variant="default" size="xs" onClick={() => setTeamModal(true)}>
              + Register team / house
            </Button>
          </Group>
        </Card>
      )}

      <Grid>
        <Grid.Col span={{ base: 12, md: 7 }}>
          {!isStaff && !state.myAttempt && state.status === 'live' ? (
            <Card withBorder radius="md" padding="xl">
              <Stack align="center" py="lg">
                <Title order={3}>Ready to begin?</Title>
                <Text c="dimmed" ta="center">{state.requiresSelectionPin ? 'Enter the shared six-digit code supplied by your quiz organizer. Your assigned question order will load after verification.' : `Click below to start your attempt for ${state.title}.`}</Text>
                {state.requiresSelectionPin && <TextInput label="Shared selection code" placeholder="Enter 6-digit code" value={selectionPin} onChange={(event) => setSelectionPin(event.currentTarget.value.replace(/\D/g, '').slice(0, 6))} maxLength={6} inputMode="numeric" />}
                {state.requiresSelectionPin && !state.selectionPinAvailable && <Text size="sm" c="orange">The organizer has not opened code access yet. Please wait for the organizer.</Text>}
                <Button size="md" disabled={state.requiresSelectionPin ? !state.selectionPinAvailable || !/^\d{6}$/.test(selectionPin) : false} onClick={() => void joinAsStudent()}>{state.requiresSelectionPin ? 'Verify code & start selection' : 'Join & Start Quiz'}</Button>
              </Stack>
            </Card>
          ) : displayedQuestion ? (
            <Card withBorder radius="md" padding="lg">
              {isStaff && state.audiencePending && (
                <Card withBorder radius="md" padding="md" mb="md" bg="blue.0">
                  <Stack gap="xs">
                    <Badge color="blue">To Audience · Full pass cycle completed</Badge>
                    <Text fw={600}>No contestant answered correctly. The audience now has the opportunity to answer.</Text>
                    <TextInput label="Audience answer" value={audienceAnswer} onChange={(event) => setAudienceAnswer(event.currentTarget.value)} placeholder="Enter the audience's response" />
                    <Checkbox checked={audienceIsCorrect} onChange={(event) => setAudienceIsCorrect(event.currentTarget.checked)} label={`Mark correct · ${state.audiencePoints ?? 0} audience points`} />
                    <Group justify="flex-end">
                      <Button loading={audienceSubmitting} disabled={!audienceAnswer.trim()} onClick={() => void submitAudienceAnswer()}>Record audience answer</Button>
                    </Group>
                  </Stack>
                </Card>
              )}
              <Group justify="space-between" mb="sm">
                <Badge variant="light">
                  {state.activeRoundName ? `Round ${state.activeRoundOrder ?? ''}: ${state.activeRoundName} · ` : ''}Q{activeQuestionNumber} · {displayedQuestion.marks} marks
                  {state.negativeMarkingEnabled && displayedQuestion.negativeMarks > 0
                    ? ` (-${displayedQuestion.negativeMarks})`
                    : ''}
                </Badge>
                <Group gap="xs">
                  {Boolean(state.reserveQuestionsRemaining) && <Badge variant="light" color="blue">{state.reserveQuestionsRemaining} reserve(s)</Badge>}
                  <Badge variant="outline" tt="uppercase">{displayedQuestion.type.replaceAll('_', ' ')}</Badge>
                </Group>
              </Group>

              <Title order={3} mb="md">{displayedQuestion.text}</Title>
              {displayedQuestion.textNepali && <Text size="lg" mb="md" c="dimmed">{displayedQuestion.textNepali}</Text>}

              {displayedQuestion.mediaUrl && displayedQuestion.mediaType === 'image' && (
                <img
                  src={displayedQuestion.mediaUrl}
                  alt="Question visual"
                  style={{ maxWidth: '100%', maxHeight: 240, borderRadius: 8, marginBottom: 12 }}
                />
              )}
              {displayedQuestion.mediaUrl && displayedQuestion.mediaType === 'audio' && (
                <audio controls src={displayedQuestion.mediaUrl} style={{ width: '100%', marginBottom: 12 }} />
              )}
              {displayedQuestion.mediaUrl && displayedQuestion.mediaType === 'video' && (
                <video controls src={displayedQuestion.mediaUrl} style={{ width: '100%', maxHeight: 320, borderRadius: 8, marginBottom: 12 }} />
              )}

              {hasOptions ? (
                isMultiChoice ? (
                  <Stack gap="xs">
                    {displayedQuestion.options?.map((opt, idx) => (
                      <Checkbox
                        key={idx}
                        label={<Stack gap={2}><Text>{opt.text}</Text>{opt.textNepali && <Text size="sm" c="dimmed">{opt.textNepali}</Text>}</Stack>}
                        checked={selectedOpts.includes(opt.text)}
                        onChange={(e) => {
                          const checked = e.currentTarget.checked;
                          setSelectedOpts((prev) => (checked ? [...prev, opt.text] : prev.filter((x) => x !== opt.text)));
                        }}
                      />
                    ))}
                  </Stack>
                ) : (
                  <Radio.Group value={answerText} onChange={setAnswerText}>
                    <Stack gap="xs">
                      {displayedQuestion.options?.map((opt, idx) => (
                        <Radio key={idx} value={opt.text} label={<Stack gap={2}><Text>{opt.text}</Text>{opt.textNepali && <Text size="sm" c="dimmed">{opt.textNepali}</Text>}</Stack>} />
                      ))}
                    </Stack>
                  </Radio.Group>
                )
              ) : displayedQuestion.type === 'essay' || state.answerMode === 'written' || state.answerMode === 'written_submission' ? (
                <Textarea
                  label="Written answer"
                  placeholder="Write your answer"
                  minRows={4}
                  autosize
                  value={answerText}
                  onChange={(e) => setAnswerText(e.currentTarget.value)}
                />
              ) : (
                <TextInput
                  label="Your answer"
                  placeholder={displayedQuestion.type === 'true_false' ? 'True or False' : 'Type your answer'}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.currentTarget.value)}
                />
              )}

              {(state.revealedAnswer || isStaff) && displayedQuestion.correctAnswer && (
                <Card withBorder mt="md" padding="sm" bg="teal.0">
                  <Text size="sm" fw={700} c="teal.9">Correct answer: {displayedQuestion.correctAnswer}{displayedQuestion.correctAnswerNepali ? ` / ${displayedQuestion.correctAnswerNepali}` : ''}</Text>
                  {displayedQuestion.explanation && <Text size="xs" c="teal.8" mt={4}>{displayedQuestion.explanation}</Text>}
                </Card>
              )}

              {isStaff && !state.audiencePending && state.allowPass !== false && (state.participationMode === 'group' || state.participationMode === 'house') && (
                <Checkbox
                  mt="md"
                  checked={passQuestion}
                  onChange={(event) => {
                    const checked = event.currentTarget.checked;
                    setPassQuestion(checked);
                    if (checked) { setAnswerText(''); setSelectedOpts([]); }
                  }}
                  label={`Pass this question to the next team (${state.passPoints ?? 5} points if answered correctly)${state.maxPassesPerQuestion ? ` · ${Math.max(0, state.maxPassesPerQuestion - (state.currentQuestionPassCount ?? 0))} passes remaining` : ' · unlimited passes'}`} disabled={Boolean(state.maxPassesPerQuestion && (state.currentQuestionPassCount ?? 0) >= state.maxPassesPerQuestion)}
                />
              )}

              <Group justify="space-between" mt="lg">
                {!isStaff && state.liveDeliveryMode === 'self_paced' ? (
                  <Group>
                    <Button
                      variant="default"
                      size="xs"
                      disabled={activeIdx === 0}
                      onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="default"
                      size="xs"
                      disabled={activeIdx + 1 >= state.questions.length}
                      onClick={() => setActiveIdx((i) => Math.min(state.questions.length - 1, i + 1))}
                    >
                      Next
                    </Button>
                  </Group>
                ) : (
                  isStaff && state.standings.length > 0 && (
                    <Select
                      placeholder="Score for team/house..."
                      size="xs"
                      w={220}
                      data={state.standings.map((s) => ({ value: s._id, label: s.participantName }))}
                      value={selectedAttemptId}
                      onChange={setSelectedAttemptId}
                    />
                  )
                )}

                <Group>
                  {state.status === 'live' && !isStaff
                    && (['buzzer', 'early_buzzer', 'knockout_buzzer', 'continuous_buzzer', 'fastest_finger'].includes(state.roundFormat || '')
                      || ['buzzer', 'early_buzzer'].includes(state.answerMode || '')) && (
                    <Button
                      color="orange"
                      variant="filled"
                      disabled={!state.myAttempt || Boolean(state.buzzedAttemptId)}
                      onClick={() => void pressBuzzer()}
                    >
                      {state.buzzedAttemptId === state.myAttempt?._id ? 'You won the buzzer' : state.buzzedAttemptId ? 'Buzzer locked' : 'BUZZ IN'}
                    </Button>
                  )}
                  {state.buzzedAttemptId && (
                    <Badge color="orange" variant="light">
                      Buzzer claimed by {state.standings.find((entry) => entry._id === state.buzzedAttemptId)?.participantName || 'a participant'}
                    </Badge>
                  )}
                  {state.status === 'live' && (
                    <Button
                      loading={submitting}
                      leftSection={<IconCheck size={15} />}
                      disabled={isStaff && !selectedAttemptId}
                      onClick={() => void submitAnswer(isStaff ? selectedAttemptId || undefined : undefined)}
                    >
                      {isStaff && passQuestion ? 'Pass to next team' : isStaff ? 'Record team answer' : 'Save answer'}
                    </Button>
                  )}
                  {!isStaff && state.myAttempt && state.myAttempt.status === 'in_progress' && (
                    <Button color="teal" onClick={() => void finishAttempt()}>
                      Submit & Finish
                    </Button>
                  )}
                </Group>
              </Group>
            </Card>
          ) : (
            <Card withBorder radius="md" padding="lg">
              <Text c="dimmed">No question active yet.</Text>
            </Card>
          )}
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 5 }}>
          <Card withBorder radius="md" padding="lg">
            <Group justify="space-between" mb="sm">
              <Title order={4}>Live Standings</Title>
              <Badge variant="light">{state.participantCount} participants</Badge>
            </Group>
            {state.standings.length === 0 ? (
              <Text size="sm" c="dimmed">Participants will appear here as they join.</Text>
            ) : (
              <Table striped withTableBorder>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>#</Table.Th>
                    <Table.Th>Participant</Table.Th>
                    <Table.Th>Score</Table.Th>
                    {isStaff && <Table.Th>Grade</Table.Th>}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {state.standings.map((s) => (
                    <Table.Tr key={s._id}>
                      <Table.Td>{s.rank}</Table.Td>
                      <Table.Td>
                        <Text size="sm" fw={500}>{s.participantName}</Text>
                        <Text size="xs" c="dimmed">{s.correctCount}✓ · {s.wrongCount}✗ · {s.passedCount ?? 0} passed</Text>
                      </Table.Td>
                      <Table.Td>
                        <Badge color="indigo">{s.totalScore} / {s.maxScore}</Badge>
                      </Table.Td>
                      {isStaff && (
                        <Table.Td>
                          <Button
                            size="xs"
                            variant="subtle"
                            onClick={() => {
                              setGradeModalAttemptId(s._id);
                              setGradeQuestionId(displayedQuestion?.questionId || state.questions[0]?.questionId || null);
                              setGradeMarks(displayedQuestion?.marks ?? 1);
                            }}
                          >
                            Adjust
                          </Button>
                        </Table.Td>
                      )}
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Card>
        </Grid.Col>
      </Grid>

      <Modal opened={teamModal} onClose={() => setTeamModal(false)} title="Register participant / team / house" centered>
        <Stack>
          <Select
            label="Participant type"
            value={teamType}
            onChange={(v) => v && setTeamType(v as 'team' | 'house')}
            data={[
              { value: 'team', label: 'Team / Group' },
              { value: 'house', label: 'School House' },
            ]}
          />
          {teamType === 'house' ? (
            <Select
              label="House"
              data={houses.map((h) => ({ value: h._id, label: h.name }))}
              value={teamHouseId}
              onChange={setTeamHouseId}
            />
          ) : (
            <TextInput label="Team name" placeholder="e.g. Team Alpha" value={teamName} onChange={(e) => setTeamName(e.currentTarget.value)} />
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setTeamModal(false)}>Cancel</Button>
            <Button onClick={() => void registerTeam()}>Register</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={gradeModalAttemptId !== null} onClose={() => setGradeModalAttemptId(null)} title="Manual grading / score adjustment" centered>
        <Stack>
          <Select
            label="Question"
            data={state.questions.map((q) => ({ value: q.questionId, label: `Q${q.order}: ${q.text.slice(0, 50)}` }))}
            value={gradeQuestionId}
            onChange={setGradeQuestionId}
          />
          <NumberInput label="Marks awarded" step={0.5} value={gradeMarks} onChange={(v) => setGradeMarks(Number(v) || 0)} />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setGradeModalAttemptId(null)}>Cancel</Button>
            <Button onClick={() => void submitManualGrade()}>Save grade</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
