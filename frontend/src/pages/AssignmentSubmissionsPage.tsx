import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Checkbox, Group, Modal, NumberInput,
  Stack, Table, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconHistory } from '@tabler/icons-react';
import api from '../lib/api';

interface AssignmentQuestion {
  questionId: string;
  questionText: string;
  questionLatex?: string;
  questionType: string;
  options: Array<{ key: string; text: string }>;
  marks: number;
  negativeMarks: number;
}
interface AssignmentDetails {
  _id: string;
  periodId?: { periodNumber: number; startTime: string; endTime: string } | string;
  dayOfWeek?: string;
  sessionType?: string;
  title: string;
  kind: string;
  totalMarks: number;
  questions: AssignmentQuestion[];
  classId: { className: string; section: string };
  subjectId: { name: string; code: string };
}
interface SubmittedAnswer {
  questionId: string;
  answerText?: string;
  answerLatex?: string;
  selectedOptionKeys: string[];
  attachmentUrl?: string;
}
interface SubmissionRow {
  student: { _id: string; admissionNumber: string; firstName: string; middleName?: string; lastName: string };
  responseId: string | null;
  status: string;
  attemptCount: number;
  submittedAt?: string | null;
  isLate: boolean;
  isEvaluated: boolean;
  submissionAttempt: number | null;
  answers: SubmittedAnswer[];
}
interface SubmissionPage {
  data: SubmissionRow[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}
interface GradeDraft {
  marksAwarded: number;
  useAutoMark: boolean;
  feedback: string;
  weaknessTags: string;
  strengths: string;
}
interface EvaluationHistoryItem {
  _id: string;
  submissionAttempt: number;
  revision: number;
  marksAwarded: number;
  totalMarks: number;
  percentage: number;
  overallFeedback?: string;
  nextSteps?: string;
  evaluatedAt: string;
}

export function AssignmentSubmissionsPage() {
  const { assignmentId = '' } = useParams();
  const [assignment, setAssignment] = useState<AssignmentDetails | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SubmissionRow | null>(null);
  const [grades, setGrades] = useState<Record<string, GradeDraft>>({});
  const [overallFeedback, setOverallFeedback] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<EvaluationHistoryItem[] | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [assignmentResponse, submissionResponse] = await Promise.all([
        api.get<AssignmentDetails>('/assignments/' + assignmentId),
        api.get<SubmissionPage>('/responses/' + assignmentId + '/submissions', { params: { page: 1, limit: 100 } }),
      ]);
      setAssignment(assignmentResponse.data);
      setSubmissions(submissionResponse.data.data);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Submissions unavailable', message: response.response?.data?.message || 'Could not load this assignment register.', color: 'red' });
    } finally { setLoading(false); }
  }, [assignmentId]);

  useEffect(() => { void load(); }, [load]);

  const openEvaluation = (row: SubmissionRow) => {
    if (!assignment) return;
    const next: Record<string, GradeDraft> = {};
    assignment.questions.forEach((question) => {
      next[question.questionId] = { marksAwarded: 0, useAutoMark: ['mcq', 'true_false'].includes(question.questionType), feedback: '', weaknessTags: '', strengths: '' };
    });
    setGrades(next);
    setOverallFeedback('');
    setNextSteps('');
    setSelected(row);
  };

  const updateGrade = (questionId: string, patch: Partial<GradeDraft>) => {
    setGrades((current) => ({
      ...current,
      [questionId]: { ...(current[questionId] ?? { marksAwarded: 0, useAutoMark: false, feedback: '', weaknessTags: '', strengths: '' }), ...patch },
    }));
  };

  const saveEvaluation = async () => {
    if (!assignment || !selected?.responseId) return;
    const questionResults = assignment.questions.map((question) => {
      const grade = grades[question.questionId] ?? { marksAwarded: 0, useAutoMark: ['mcq', 'true_false'].includes(question.questionType), feedback: '', weaknessTags: '', strengths: '' };
      const result: Record<string, unknown> = {
        questionId: question.questionId,
        feedback: grade.feedback.trim() || undefined,
        weaknessTags: grade.weaknessTags.split(',').map((item) => item.trim()).filter(Boolean),
        strengths: grade.strengths.split(',').map((item) => item.trim()).filter(Boolean),
      };
      if (!grade.useAutoMark) result.marksAwarded = grade.marksAwarded;
      return result;
    });
    setSaving(true);
    try {
      await api.post('/evaluations/' + selected.responseId, { questionResults, overallFeedback, nextSteps });
      notifications.show({ title: 'Evaluation saved', message: 'Marks and learning feedback have been recorded.', color: 'green' });
      setSelected(null);
      await load();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({ title: 'Could not save evaluation', message: Array.isArray(message) ? message.join(', ') : message || 'Please check marks and feedback.', color: 'red' });
    } finally { setSaving(false); }
  };

  const loadHistory = async (row: SubmissionRow) => {
    if (!row.responseId) return;
    try {
      const { data } = await api.get<EvaluationHistoryItem[]>('/evaluations/' + row.responseId + '/history');
      setHistory(data);
    } catch {
      notifications.show({ title: 'History unavailable', message: 'Could not load evaluation history.', color: 'red' });
    }
  };

  const getAnswer = (row: SubmissionRow, questionId: string) => row.answers.find((answer) => answer.questionId === questionId);

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Teaching & assessment</Text><Title order={2}>Submission register</Title></div>
        <Button variant="light" onClick={() => void load()}>Refresh</Button>
      </div>
      {assignment && (
        <Card withBorder radius="lg" mb="lg">
          <Title order={3}>{assignment.title}</Title>
          <Text size="sm" c="dimmed">{assignment.classId?.className} {assignment.classId?.section} · {assignment.subjectId?.name} · {assignment.kind}</Text>
          <Text size="xs" c="dimmed">{typeof assignment.periodId === 'object' && assignment.periodId ? 'Period ' + assignment.periodId.periodNumber + ' · ' + assignment.periodId.startTime + '–' + assignment.periodId.endTime : 'Period not specified'}{assignment.dayOfWeek ? ' · ' + assignment.dayOfWeek : ''}{assignment.sessionType ? ' · ' + assignment.sessionType.replaceAll('_', ' ') : ''}</Text>
          <Text size="sm" mt="xs">{assignment.questions.length} questions · {assignment.totalMarks} total marks</Text>
        </Card>
      )}
      {loading && <Text c="dimmed">Loading submission register…</Text>}
      {!loading && assignment && (
        <Card withBorder radius="lg">
          <Group justify="space-between" mb="md"><Title order={3}>Students</Title><Badge variant="light">{submissions.length} shown</Badge></Group>
          <Table.ScrollContainer minWidth={780}>
            <Table striped highlightOnHover>
              <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Status</Table.Th><Table.Th>Attempts</Table.Th><Table.Th>Submitted</Table.Th><Table.Th>Actions</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                {submissions.map((row) => (
                  <Table.Tr key={row.student._id}>
                    <Table.Td><Text fw={600} size="sm">{[row.student.firstName, row.student.middleName, row.student.lastName].filter(Boolean).join(' ')}</Text><Text size="xs" c="dimmed">{row.student.admissionNumber}</Text></Table.Td>
                    <Table.Td><Badge color={row.status === 'evaluated' ? 'green' : row.status === 'missing' ? 'red' : row.status === 'late' ? 'orange' : 'blue'}>{row.status.replaceAll('_', ' ')}</Badge></Table.Td>
                    <Table.Td>{row.attemptCount}</Table.Td>
                    <Table.Td>{row.submittedAt ? new Date(row.submittedAt).toLocaleString() : '—'}</Table.Td>
                    <Table.Td><Group gap="xs">
                      {row.responseId && row.status !== 'missing' && <Button size="xs" onClick={() => openEvaluation(row)}>{row.isEvaluated ? 'Revise evaluation' : 'Evaluate'}</Button>}
                      {row.isEvaluated && <Button size="xs" variant="light" leftSection={<IconHistory size={14} />} onClick={() => void loadHistory(row)}>History</Button>}
                    </Group></Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Card>
      )}

      <Modal opened={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? 'Evaluate: ' + selected.student.firstName + ' ' + selected.student.lastName : 'Evaluate submission'} size="xl" centered>
        {selected && assignment && (
          <Stack gap="lg">
            <Alert color="blue" title="Evaluate the latest attempt">
              MCQ and True/False questions are auto-marked when a supported answer key exists. Enter marks for other question types.
            </Alert>
            {assignment.questions.map((question, index) => {
              const answer = getAnswer(selected, question.questionId);
              const grade = grades[question.questionId] ?? { marksAwarded: 0, feedback: '', weaknessTags: '', strengths: '' };
              const selectedOptions = question.options.filter((option) => answer?.selectedOptionKeys?.includes(option.key)).map((option) => option.text);
              const autoMarked = ['mcq', 'true_false'].includes(question.questionType);
              return (
                <Card key={question.questionId} withBorder radius="md">
                  <Group justify="space-between" mb="xs"><Text fw={700}>Question {index + 1}: {question.questionText}</Text><Badge variant="light">{question.marks} marks</Badge></Group>
                  {question.questionLatex && <Text size="sm" c="dimmed">{question.questionLatex}</Text>}
                  <Text size="xs" fw={700} c="dimmed" mt="sm">STUDENT ANSWER</Text>
                  <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>{selectedOptions.length ? selectedOptions.join(', ') : answer?.answerText || answer?.answerLatex || 'No answer text recorded'}</Text>
                  {answer?.attachmentUrl && <Text size="xs" c="blue">Attachment: {answer.attachmentUrl}</Text>}
                  {autoMarked && (
                    <Checkbox mt="sm" label="Use automatic marking when an answer key is available" checked={grade.useAutoMark} onChange={(event) => updateGrade(question.questionId, { useAutoMark: event.currentTarget.checked })} />
                  )}
                  {!grade.useAutoMark && (
                    <NumberInput mt="md" label="Marks awarded" min={-question.negativeMarks} max={question.marks} value={grade.marksAwarded} onChange={(value) => updateGrade(question.questionId, { marksAwarded: typeof value === 'number' ? value : 0 })} />
                  )}
                  <Textarea mt="sm" label="Question feedback (optional)" value={grade.feedback} onChange={(event) => updateGrade(question.questionId, { feedback: event.currentTarget.value })} minRows={2} />
                  <TextInput mt="sm" label="Weakness tags (comma separated)" value={grade.weaknessTags} onChange={(event) => updateGrade(question.questionId, { weaknessTags: event.currentTarget.value })} />
                  <TextInput mt="sm" label="Strengths (comma separated)" value={grade.strengths} onChange={(event) => updateGrade(question.questionId, { strengths: event.currentTarget.value })} />
                </Card>
              );
            })}
            <Textarea label="Overall feedback" value={overallFeedback} onChange={(event) => setOverallFeedback(event.currentTarget.value)} minRows={2} />
            <Textarea label="Next steps" value={nextSteps} onChange={(event) => setNextSteps(event.currentTarget.value)} minRows={2} />
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setSelected(null)}>Cancel</Button>
              <Button leftSection={<IconCheck size={16} />} loading={saving} onClick={() => void saveEvaluation()}>Save evaluation</Button>
            </Group>
          </Stack>
        )}
      </Modal>

      <Modal opened={history !== null} onClose={() => setHistory(null)} title="Evaluation history" centered>
        <Stack gap="sm">
          {history?.map((item) => (
            <Card key={item._id} withBorder radius="md">
              <Group justify="space-between"><Text fw={700}>Attempt {item.submissionAttempt} · Revision {item.revision}</Text><Badge>{item.percentage.toFixed(1)}%</Badge></Group>
              <Text size="sm">{item.marksAwarded} / {item.totalMarks} marks</Text>
              {item.overallFeedback && <Text size="sm" mt="xs">{item.overallFeedback}</Text>}
              {item.nextSteps && <Text size="sm" c="dimmed">{item.nextSteps}</Text>}
              <Text size="xs" c="dimmed" mt="xs">{new Date(item.evaluatedAt).toLocaleString()}</Text>
            </Card>
          ))}
          {!history?.length && <Text size="sm" c="dimmed">No evaluation history recorded.</Text>}
        </Stack>
      </Modal>
    </div>
  );
}
