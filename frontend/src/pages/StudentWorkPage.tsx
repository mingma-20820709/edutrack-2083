import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Badge, Button, Card, Group, Modal, Radio, SimpleGrid, Stack,
  Text, Textarea, Title,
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
  options: QuestionOption[];
  marks: number;
  difficulty: string;
}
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
  topicId?: { title: string } | string;
  classId?: { className: string; section: string } | string;
  submission: { status: string; attemptCount: number; lastSubmittedAt?: string | null; isLate: boolean; isEvaluated: boolean };
}
interface AnswerDraft { answerText: string; answerLatex: string; selectedOptionKeys: string[] }

export function StudentWorkPage() {
  const [assignments, setAssignments] = useState<StudentAssignment[]>([]);
  const [selected, setSelected] = useState<StudentAssignment | null>(null);
  const [answers, setAnswers] = useState<Record<string, AnswerDraft>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
      next[question.questionId] = { answerText: '', answerLatex: '', selectedOptionKeys: [] };
    });
    setAnswers(next);
  };

  const updateAnswer = (questionId: string, patch: Partial<AnswerDraft>) => {
    setAnswers((current) => ({
      ...current,
      [questionId]: { ...(current[questionId] ?? { answerText: '', answerLatex: '', selectedOptionKeys: [] }), ...patch },
    }));
  };

  const submit = async () => {
    if (!selected) return;
    const payload = {
      answers: selected.questions.map((question) => {
        const answer = answers[question.questionId] ?? { answerText: '', answerLatex: '', selectedOptionKeys: [] };
        return {
          questionId: question.questionId,
          answerText: answer.answerText.trim() || undefined,
          answerLatex: answer.answerLatex.trim() || undefined,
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
                </div>
                <Text size="sm" fw={700}>{assignment.questions.reduce((sum, question) => sum + question.marks, 0)} marks</Text>
              </Group>
              {assignment.instructions && <Text size="sm" mt="sm">{assignment.instructions}</Text>}
              <SimpleGrid cols={{ base: 2, sm: 3 }} mt="md">
                <div><Text size="xs" c="dimmed">Questions</Text><Text fw={600}>{assignment.questions.length}</Text></div>
                <div><Text size="xs" c="dimmed">{assignment.kind === 'homework' ? 'Due date' : 'Class date'}</Text><Text fw={600}>{assignment.dueAt ? new Date(assignment.dueAt).toLocaleDateString() : assignment.sessionDate ? new Date(assignment.sessionDate).toLocaleDateString() : '—'}</Text></div>
                <div><Text size="xs" c="dimmed">Attempts</Text><Text fw={600}>{assignment.submission.attemptCount} / {assignment.maxAttempts}</Text></div>
              </SimpleGrid>
              <Group justify="flex-end" mt="md">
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
                    <Badge variant="light">{question.marks} marks · {question.difficulty}</Badge>
                  </Group>
                  <Text>{question.questionText}</Text>
                  {question.questionLatex && <Text size="sm" c="dimmed" mt="xs">{question.questionLatex}</Text>}
                  {isChoice ? (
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
                      label={question.questionType === 'mathematical' ? 'Answer (you may enter mathematical notation)' : 'Your answer'}
                      minRows={3}
                      value={answer.answerText}
                      onChange={(event) => updateAnswer(question.questionId, { answerText: event.currentTarget.value })}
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
    </div>
  );
}
