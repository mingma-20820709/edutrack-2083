import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Badge, Button, Card, Group, Modal, Radio, SimpleGrid, Stack,
  Text, Textarea, TextInput, Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconBook, IconSend } from '@tabler/icons-react';
import api from '../lib/api';

interface QuestionOption { key: string; text: string; latex?: string }
interface AssignedQuestion {
  questionId: string;
  questionText: string;
  questionLatex?: string;
  questionType: string;
  assessmentMode?: string;
  assessmentCriteria?: string[];
  options: QuestionOption[];
  marks: number;
  difficulty: string;
}
interface PeriodSummary { periodNumber: number; startTime: string; endTime: string; sessionType: string }
interface StudentAssignment {
  _id: string;
  title: string;
  instructions?: string;
  kind: 'classwork' | 'homework';
  status: 'published' | 'closed';
  assignedAt: string;
  sessionDate?: string;
  dueAt?: string;
  maxAttempts: number;
  allowLateSubmission: boolean;
  questions: AssignedQuestion[];
  subjectId?: { name: string; code: string } | string;
  periodId?: PeriodSummary | string;
  dayOfWeek?: string;
  sessionType?: string;
  topicId?: { title: string } | string;
  classId?: { className: string; section: string } | string;
  teacherRecord?: {
    completion?: string; timeliness?: string; participation?: string; handwriting?: string; bookStatus?: string; remarks?: string;
    questionObservations?: Array<{ questionText: string; criterionResults?: Array<{ criterion: string; value: string; remark?: string }>; remark?: string }>;
  };
  submission: { status: string; attemptCount: number; lastSubmittedAt?: string | null; isLate: boolean; isEvaluated: boolean };
}
interface AnswerDraft { answerText: string; answerLatex: string; attachmentUrl: string; selectedOptionKeys: string[] }
interface EvaluationFeedback {
  totalMarks: number;
  marksAwarded: number;
  percentage: number;
  questionResults: Array<{
    questionId: string;
    marksAwarded: number;
    maxMarks: number;
    feedback?: string;
    weaknessTags: string[];
    strengths: string[];
    criterionResults?: Array<{ criterion: string; value: string; remark?: string }>;
  }>;
  overallFeedback?: string;
  nextSteps?: string;
  evaluatedAt: string;
}

export function StudentWorkPage() {
  const [assignments, setAssignments] = useState<StudentAssignment[]>([]);
  const [selected, setSelected] = useState<StudentAssignment | null>(null);
  const [answers, setAnswers] = useState<Record<string, AnswerDraft>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState<{ assignment: StudentAssignment; evaluation: EvaluationFeedback } | null>(null);
  const [loadingFeedback, setLoadingFeedback] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<StudentAssignment[]>('/responses/assigned');
      setAssignments(data);
    } catch {
      setError('Your assigned work could not be loaded. Please refresh and try again.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const openAssignment = (assignment: StudentAssignment) => {
    setSelected(assignment);
    const next: Record<string, AnswerDraft> = {};
    assignment.questions.forEach((question) => {
      next[question.questionId] = { answerText: '', answerLatex: '', attachmentUrl: '', selectedOptionKeys: [] };
    });
    setAnswers(next);
  };

  const updateAnswer = (questionId: string, patch: Partial<AnswerDraft>) => {
    setAnswers((current) => ({
      ...current,
      [questionId]: { ...(current[questionId] ?? { answerText: '', answerLatex: '', attachmentUrl: '', selectedOptionKeys: [] }), ...patch },
    }));
  };

  const submit = async () => {
    if (!selected) return;
    const payload = {
      answers: selected.questions.map((question) => {
        const answer = answers[question.questionId] ?? { answerText: '', answerLatex: '', attachmentUrl: '', selectedOptionKeys: [] };
        return {
          questionId: question.questionId,
          answerText: answer.answerText.trim() || undefined,
          answerLatex: answer.answerLatex.trim() || undefined,
          attachmentUrl: answer.attachmentUrl.trim() || undefined,
          selectedOptionKeys: answer.selectedOptionKeys,
        };
      }),
    };
    setSubmitting(true);
    try {
      await api.post('/responses/' + selected._id + '/submit', payload);
      notifications.show({ title: 'Work submitted', message: 'Your answers have been submitted successfully.', color: 'green' });
      setSelected(null);
      await load();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({
        title: 'Submission failed',
        message: Array.isArray(message) ? message.join(', ') : message || 'Please review your answers and try again.',
        color: 'red',
      });
    } finally { setSubmitting(false); }
  };

  const viewFeedback = async (assignment: StudentAssignment) => {
    setLoadingFeedback(true);
    try {
      const { data } = await api.get<{
        attemptCount: number;
        attempts: Array<{ attemptNumber: number; evaluationId: string | EvaluationFeedback | null }>;
      }>('/responses/' + assignment._id + '/mine');
      const latest = data.attempts.find((attempt) => attempt.attemptNumber === data.attemptCount);
      if (!latest || !latest.evaluationId || typeof latest.evaluationId === 'string') {
        notifications.show({ title: 'Feedback unavailable', message: 'The latest attempt does not have published evaluation feedback yet.', color: 'yellow' });
        return;
      }
      setFeedback({ assignment, evaluation: latest.evaluationId });
    } catch {
      notifications.show({ title: 'Feedback unavailable', message: 'Could not load your evaluation feedback.', color: 'red' });
    } finally { setLoadingFeedback(false); }
  };

  const canSubmit = (assignment: StudentAssignment) => {
    const isOpen = assignment.status === 'published';
    const hasAttempts = assignment.submission.attemptCount < assignment.maxAttempts;
    const dueAllowed = !assignment.dueAt || new Date(assignment.dueAt).getTime() >= Date.now();
    return isOpen && hasAttempts && (dueAllowed || assignment.allowLateSubmission);
  };

  const statusColor = (status: string) => {
    if (status === 'evaluated') return 'green';
    if (status === 'late') return 'orange';
    if (status === 'missing') return 'red';
    if (status === 'submitted') return 'blue';
    return 'gray';
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">My learning</Text><Title order={2}>Assigned work</Title></div>
        <Button variant="light" onClick={() => void load()}>Refresh</Button>
      </div>
      {error && <Alert color="red" title="Unable to load work">{error}</Alert>}
      {loading ? <Text c="dimmed">Loading your assignments…</Text> : null}
      {!loading && !assignments.length && !error && <Alert color="blue" title="All caught up">No published classwork or homework is assigned to you right now.</Alert>}
      <Stack gap="md">
        {assignments.map((assignment) => {
          const subject = typeof assignment.subjectId === 'string' ? 'Subject' : assignment.subjectId?.name;
          const className = typeof assignment.classId === 'string' ? '' : assignment.classId?.className + ' ' + assignment.classId?.section;
          const canAttempt = canSubmit(assignment);
          return (
            <Card key={assignment._id} withBorder radius="lg">
              <Group justify="space-between" align="flex-start">
                <div>
                  <Group gap="xs"><Badge variant="light">{assignment.kind}</Badge><Badge color={statusColor(assignment.submission.isEvaluated ? 'evaluated' : assignment.submission.isLate ? 'late' : assignment.submission.status)}>{assignment.submission.isEvaluated ? 'evaluated' : assignment.submission.isLate ? 'late' : assignment.submission.status.replaceAll('_', ' ')}</Badge></Group>
                  <Title order={4} mt="xs">{assignment.title}</Title>
                  <Text size="sm" c="dimmed">{subject || 'Subject'}{className ? ' · ' + className : ''}</Text>
                  <Text size="xs" c="dimmed">{typeof assignment.periodId === 'object' && assignment.periodId ? 'Period ' + assignment.periodId.periodNumber + ' · ' + assignment.periodId.startTime + '–' + assignment.periodId.endTime : 'Period not specified'}{assignment.dayOfWeek ? ' · ' + assignment.dayOfWeek : ''}{assignment.sessionType ? ' · ' + assignment.sessionType.replaceAll('_', ' ') : ''}</Text>
                </div>
                <Text size="sm" fw={700}>{assignment.questions.reduce((sum, question) => sum + (question.assessmentMode === 'read_only' ? 0 : question.marks), 0)} marks</Text>
              </Group>
              {assignment.instructions && <Text size="sm" mt="sm">{assignment.instructions}</Text>
              {assignment.teacherRecord && <Card withBorder radius="md" mt="sm">
                <Text fw={700} size="sm">Teacher's observations</Text>
                <Text size="xs" c="dimmed" mt="xs">{assignment.teacherRecord.completion ? 'Completion: ' + assignment.teacherRecord.completion.replaceAll('_', ' ') : ''}{assignment.teacherRecord.handwriting ? ' · Handwriting: ' + assignment.teacherRecord.handwriting.replaceAll('_', ' ') : ''}{assignment.teacherRecord.remarks ? ' · ' + assignment.teacherRecord.remarks : ''}</Text>
                {assignment.teacherRecord.questionObservations?.map((observation, observationIndex) => <Text key={observationIndex} size="xs" mt="xs">{observation.questionText}: {(observation.criterionResults ?? []).map((item) => item.criterion.replaceAll('_', ' ') + ' — ' + item.value.replaceAll('_', ' ')).join('; ')}</Text>)}
              </Card>}}
              <SimpleGrid cols={{ base: 2, sm: 3 }} mt="md">
                <div><Text size="xs" c="dimmed">Questions</Text><Text fw={600}>{assignment.questions.length}</Text></div>
                <div><Text size="xs" c="dimmed">{assignment.kind === 'homework' ? 'Due date' : 'Class date'}</Text><Text fw={600}>{assignment.dueAt ? new Date(assignment.dueAt).toLocaleDateString() : assignment.sessionDate ? new Date(assignment.sessionDate).toLocaleDateString() : '—'}</Text></div>
                <div><Text size="xs" c="dimmed">Attempts</Text><Text fw={600}>{assignment.submission.attemptCount} / {assignment.maxAttempts}</Text></div>
              </SimpleGrid>
              <Group justify="flex-end" mt="md">
                {assignment.submission.isEvaluated && (
                  <Button variant="light" loading={loadingFeedback} onClick={() => void viewFeedback(assignment)}>View feedback</Button>
                )}
                <Button leftSection={<IconBook size={16} />} disabled={!canAttempt} onClick={() => openAssignment(assignment)}>
                  {assignment.submission.attemptCount ? 'Try again' : 'Open assignment'}
                </Button>
              </Group>
            </Card>
          );
        })}
      </Stack>

      <Modal opened={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.title || 'Assignment'} size="xl" centered>
        {selected && (
          <Stack gap="lg">
            <Alert color="blue" title="Before submitting">Answer every question. Your submission is saved as a new attempt.</Alert>
            {selected.questions.map((question, index) => {
              const answer = answers[question.questionId] ?? { answerText: '', answerLatex: '', selectedOptionKeys: [] };
              const isChoice = question.options?.length > 0;
              return (
                <Card key={question.questionId} withBorder radius="md">
                  <Group justify="space-between" mb="sm">
                    <Text fw={700}>Question {index + 1}</Text>
                    <Badge variant="light">{question.assessmentMode === 'read_only' ? 'Read-only activity' : question.marks + ' marks · ' + question.difficulty}</Badge>
                  </Group>
                  <Text>{question.questionText}</Text>
                  {question.questionLatex && <Text size="sm" c="dimmed" mt="xs">{question.questionLatex}</Text>}
                  {question.assessmentMode === 'read_only' ? (
                    <Alert color="blue" mt="md">Read or review this activity. Your teacher will record reading, understanding, fluency and recall observations during the lesson.</Alert>
                  ) : isChoice ? (
                    <Radio.Group
                      mt="md"
                      value={answer.selectedOptionKeys[0] || ''}
                      onChange={(value) => updateAnswer(question.questionId, { selectedOptionKeys: value ? [value] : [] })}
                    >
                      <Stack gap="xs">
                        {question.options.map((option) => <Radio key={option.key} value={option.key} label={option.text} />)}
                      </Stack>
                    </Radio.Group>
                  ) : (
                    <Textarea
                      mt="md"
                      label="Your answer"
                      minRows={3}
                      value={answer.answerText}
                      onChange={(event) => updateAnswer(question.questionId, { answerText: event.currentTarget.value })}
                    />
                  )}
                  {question.questionType === 'mathematical' && (
                    <Textarea
                      mt="md"
                      label="Mathematical expression (LaTeX, optional)"
                      minRows={2}
                      value={answer.answerLatex}
                      onChange={(event) => updateAnswer(question.questionId, { answerLatex: event.currentTarget.value })}
                    />
                  )}
                  {['diagram', 'practical'].includes(question.questionType) && (
                    <TextInput
                      mt="md"
                      label="Attachment URL (optional)"
                      placeholder="Paste a link to your diagram or practical work"
                      value={answer.attachmentUrl}
                      onChange={(event) => updateAnswer(question.questionId, { attachmentUrl: event.currentTarget.value })}
                    />
                  )}
                </Card>
              );
            })}
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setSelected(null)}>Cancel</Button>
              <Button leftSection={<IconSend size={16} />} loading={submitting} onClick={() => void submit()}>Submit answers</Button>
            </Group>
          </Stack>
        )}
      </Modal>

      <Modal opened={feedback !== null} onClose={() => setFeedback(null)} title={feedback ? 'Evaluation feedback · ' + feedback.assignment.title : 'Evaluation feedback'} centered size="lg">
        {feedback && (
          <Stack gap="md">
            <Group justify="space-between">
              <div><Text size="xs" c="dimmed">Your result</Text><Title order={2}>{feedback.evaluation.marksAwarded} / {feedback.evaluation.totalMarks}</Title></div>
              <Badge size="xl" color="blue">{feedback.evaluation.percentage.toFixed(1)}%</Badge>
            </Group>
            {feedback.evaluation.overallFeedback && <Card withBorder radius="md"><Text fw={700} size="sm">Overall feedback</Text><Text size="sm" mt="xs">{feedback.evaluation.overallFeedback}</Text></Card>}
            {feedback.evaluation.questionResults.map((result, index) => {
              const question = feedback.assignment.questions.find((item) => item.questionId === result.questionId);
              return (
                <Card key={result.questionId} withBorder radius="md">
                  <Group justify="space-between"><Text fw={600} size="sm">Question {index + 1}: {question?.questionText || 'Question'}</Text><Badge variant="light">{result.marksAwarded} / {result.maxMarks}</Badge></Group>
                  {result.feedback && <Text size="sm" mt="xs">{result.feedback}</Text>}
                  {result.strengths.length > 0 && <Text size="xs" c="green" mt="xs">Strengths: {result.strengths.join(', ')}</Text>}
                  {result.weaknessTags.length > 0 && <Text size="xs" c="orange" mt="xs">Practice: {result.weaknessTags.join(', ')}</Text>}
                  {result.criterionResults?.length ? <Text size="xs" c="dimmed" mt="xs">Observations: {result.criterionResults.map((item) => item.criterion.replaceAll('_', ' ') + ' — ' + item.value.replaceAll('_', ' ')).join('; ')}</Text> : null}
                </Card>
              );
            })}
            {feedback.evaluation.nextSteps && <Card withBorder radius="md"><Text fw={700} size="sm">Next steps</Text><Text size="sm" mt="xs">{feedback.evaluation.nextSteps}</Text></Card>}
            <Text size="xs" c="dimmed">Evaluated {new Date(feedback.evaluation.evaluatedAt).toLocaleString()}</Text>
          </Stack>
        )}
      </Modal>
    </div>
  );
}
