import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Checkbox, Group, Modal, NumberInput, Select,
  SimpleGrid, Stack, Table, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconHistory } from '@tabler/icons-react';
import api from '../lib/api';

interface AssignmentQuestion {
  questionId: string;
  questionText: string;
  questionLatex?: string;
  questionType: string;
  assessmentMode?: string;
  assessmentCriteria?: string[];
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
  studentRecords?: Array<{ studentId: string; completion: string; timeliness: string; participation: string; handwriting: string; bookStatus: string; remarks?: string; questionObservations?: Array<{ questionId: string; criterionResults?: Array<{ criterion: string; value: string; remark?: string }>; remark?: string }> }>;
}
interface ClassworkRecordDraft { completion: string; timeliness: string; participation: string; handwriting: string; bookStatus: string; remarks: string; }
interface QuestionObservationDraft { questionId: string; criterionResults: Record<string, string>; }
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
  criterionResults: Record<string, string>;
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

const criterionLabels: Record<string, string> = {
  memorization: 'Memorization', meaning: 'Understanding meaning', fluency: 'Reading fluency',
  pronunciation: 'Pronunciation', recall: 'Recall', correctness: 'Answer correctness',
  independence: 'Independence / help required', working_steps: 'Working steps', handwriting: 'Handwriting',
  letter_formation: 'Letter formation', spacing: 'Spacing', alignment: 'Alignment', presentation: 'Presentation',
};
const criterionValueOptions: Record<string, Array<{ value: string; label: string }>> = {
  memorization: [{value:'memorized',label:'Memorized'},{value:'partly_memorized',label:'Partly memorized'},{value:'not_memorized',label:'Not memorized'}],
  meaning: [{value:'understands',label:'Understands meaning'},{value:'partly_understands',label:'Partly understands'},{value:'needs_explanation',label:'Needs explanation'}],
  fluency: [{value:'fluent',label:'Fluent'},{value:'some_hesitation',label:'Some hesitation'},{value:'frequent_hesitation',label:'Frequent hesitation'}],
  pronunciation: [{value:'clear',label:'Clear'},{value:'some_errors',label:'Some errors'},{value:'needs_practice',label:'Needs practice'}],
  recall: [{value:'independent',label:'Independent recall'},{value:'with_prompting',label:'With prompting'},{value:'needs_support',label:'Needs support'}],
  correctness: [{value:'correct',label:'Correct'},{value:'partly_correct',label:'Partly correct'},{value:'incorrect',label:'Incorrect'},{value:'not_evaluated',label:'Not evaluated'}],
  independence: [{value:'independent',label:'Independent'},{value:'verbal_help',label:'Verbal help'},{value:'guided_help',label:'Guided help'},{value:'demonstration_required',label:'Demonstration required'}],
  working_steps: [{value:'correct_steps',label:'Correct steps'},{value:'some_step_errors',label:'Some step errors'},{value:'needs_step_by_step_support',label:'Needs step-by-step support'}],
  handwriting: [{value:'good',label:'Good'},{value:'satisfactory',label:'Satisfactory'},{value:'needs_improvement',label:'Needs improvement'}],
  letter_formation: [{value:'clear_letter_formation',label:'Clear'},{value:'inconsistent',label:'Inconsistent'},{value:'difficult_to_read',label:'Difficult to read'}],
  spacing: [{value:'consistent',label:'Consistent'},{value:'uneven',label:'Uneven'}],
  alignment: [{value:'proper',label:'Proper'},{value:'irregular',label:'Irregular'}],
  presentation: [{value:'neat',label:'Neat'},{value:'some_overwriting',label:'Some overwriting'},{value:'many_corrections',label:'Many corrections'},{value:'disorganized',label:'Disorganized'}],
};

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
  const [classworkRecords, setClassworkRecords] = useState<Record<string, ClassworkRecordDraft>>({});
  const [savingClasswork, setSavingClasswork] = useState(false);
  const [questionObservations, setQuestionObservations] = useState<Record<string, QuestionObservationDraft[]>>({});
  const [selectedObservationStudentId, setSelectedObservationStudentId] = useState<string | null>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [submissionStatusFilter, setSubmissionStatusFilter] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [assignmentResponse, submissionResponse] = await Promise.all([
        api.get<AssignmentDetails>('/assignments/' + assignmentId),
        api.get<SubmissionPage>('/responses/' + assignmentId + '/submissions', { params: { page: 1, limit: 100 } }),
      ]);
      setAssignment(assignmentResponse.data);
      setSubmissions(submissionResponse.data.data);
      const saved = new Map((assignmentResponse.data.studentRecords ?? []).map((item) => [item.studentId, item]));
      const drafts: Record<string, ClassworkRecordDraft> = {};
      submissionResponse.data.data.forEach((row) => {
        const item = saved.get(row.student._id);
        drafts[row.student._id] = {
          completion: item?.completion ?? 'not_completed', timeliness: item?.timeliness ?? 'on_time',
          participation: item?.participation ?? 'did_work', handwriting: item?.handwriting ?? 'not_assessed',
          bookStatus: item?.bookStatus ?? 'not_required', remarks: item?.remarks ?? '',
        };
      });
      setClassworkRecords(drafts);
      setQuestionObservations(Object.fromEntries((assignmentResponse.data.studentRecords ?? []).map((item) => [
        item.studentId,
        (item.questionObservations ?? []).map((observation) => ({
          questionId: observation.questionId,
          criterionResults: Object.fromEntries((observation.criterionResults ?? []).map((result) => [result.criterion, result.value])),
        })),
      ])));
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
      next[question.questionId] = { marksAwarded: 0, useAutoMark: question.assessmentMode !== 'read_only' && ['mcq', 'true_false'].includes(question.questionType), feedback: '', weaknessTags: '', strengths: '', criterionResults: {} };
    });
    setGrades(next);
    setOverallFeedback('');
    setNextSteps('');
    setSelected(row);
  };

  const updateGrade = (questionId: string, patch: Partial<GradeDraft>) => {
    setGrades((current) => ({
      ...current,
      [questionId]: { ...(current[questionId] ?? { marksAwarded: 0, useAutoMark: false, feedback: '', weaknessTags: '', strengths: '', criterionResults: {} }), ...patch },
    }));
  };

  const saveEvaluation = async () => {
    if (!assignment || !selected?.responseId) return;
    const questionResults = assignment.questions.map((question) => {
      const grade = grades[question.questionId] ?? { marksAwarded: 0, useAutoMark: question.assessmentMode !== 'read_only' && ['mcq', 'true_false'].includes(question.questionType), feedback: '', weaknessTags: '', strengths: '', criterionResults: {} };
      const result: Record<string, unknown> = {
        questionId: question.questionId,
        feedback: grade.feedback.trim() || undefined,
        weaknessTags: grade.weaknessTags.split(',').map((item) => item.trim()).filter(Boolean),
        strengths: grade.strengths.split(',').map((item) => item.trim()).filter(Boolean),
        criterionResults: Object.entries(grade.criterionResults ?? {}).filter(([, value]) => Boolean(value)).map(([criterion, value]) => ({ criterion, value })),
      };
      if (question.assessmentMode !== 'read_only' && !grade.useAutoMark) result.marksAwarded = grade.marksAwarded;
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


  const updateClassworkRecord = (studentId: string, patch: Partial<ClassworkRecordDraft>) => {
    setClassworkRecords((current) => ({ ...current, [studentId]: {
      ...(current[studentId] ?? { completion: 'not_completed', timeliness: 'on_time', participation: 'did_work', handwriting: 'not_assessed', bookStatus: 'not_required', remarks: '' }), ...patch,
    }}));
  };

  const updateQuestionObservation = (studentId: string, questionId: string, criterion: string, value: string) => {
    setQuestionObservations((current) => {
      const rows = current[studentId] ?? [];
      const existing = rows.find((item) => item.questionId === questionId);
      const next = existing
        ? rows.map((item) => item.questionId === questionId ? { ...item, criterionResults: { ...item.criterionResults, [criterion]: value } } : item)
        : [...rows, { questionId, criterionResults: { [criterion]: value } }];
      return { ...current, [studentId]: next };
    });
  };

  const saveClassworkRegister = async () => {
    const records = submissions.map((row) => ({
      studentId: row.student._id,
      ...(classworkRecords[row.student._id] ?? {}),
      questionObservations: (questionObservations[row.student._id] ?? []).map((observation) => ({
        questionId: observation.questionId,
        criterionResults: Object.entries(observation.criterionResults).filter(([, value]) => Boolean(value)).map(([criterion, value]) => ({ criterion, value })),
      })),
    }));
    setSavingClasswork(true);
    try {
      await api.patch('/assignments/' + assignmentId + '/student-records', { records });
      notifications.show({ title: 'Classwork register saved', message: 'Student performance observations have been saved.', color: 'green' });
      await load();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({ title: 'Could not save classwork register', message: Array.isArray(message) ? message.join(', ') : message || 'Please try again.', color: 'red' });
    } finally { setSavingClasswork(false); }
  };

  const getAnswer = (row: SubmissionRow, questionId: string) => row.answers.find((answer) => answer.questionId === questionId);
  const filteredSubmissions = submissions.filter((row) => {
    const name = [row.student.firstName, row.student.middleName, row.student.lastName].filter(Boolean).join(' ');
    const matchesSearch = (name + ' ' + row.student.admissionNumber).toLowerCase().includes(studentSearch.trim().toLowerCase());
    return matchesSearch && (!submissionStatusFilter || row.status === submissionStatusFilter);
  });
  const submissionCounts = {
    submitted: submissions.filter((row) => row.responseId && row.status !== 'missing').length,
    evaluated: submissions.filter((row) => row.isEvaluated).length,
    awaiting: submissions.filter((row) => row.responseId && !row.isEvaluated).length,
    missing: submissions.filter((row) => row.status === 'missing').length,
  };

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
      {!loading && assignment && ['classwork', 'homework'].includes(assignment.kind) && (
        <Card withBorder radius="lg" mb="lg">
          <Group justify="space-between" mb="md">
            <div><Title order={3}>{assignment.kind === 'homework' ? 'Homework checking register' : 'Classwork performance register'}</Title><Text size="xs" c="dimmed">Record each student's completion, work habits and question-level learning observations.</Text></div>
            <Button loading={savingClasswork} onClick={() => void saveClassworkRegister()}>Save student records</Button>
          </Group>
          <SimpleGrid cols={{ base: 2, sm: 4 }} mb="md">
            <Card withBorder><Text size="xs" c="dimmed">Completed</Text><Title order={3}>{Object.values(classworkRecords).filter((item) => item.completion === 'completed').length}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Partially completed</Text><Title order={3}>{Object.values(classworkRecords).filter((item) => item.completion === 'partial').length}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Not completed</Text><Title order={3}>{Object.values(classworkRecords).filter((item) => item.completion === 'not_completed').length}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Missing book</Text><Title order={3}>{Object.values(classworkRecords).filter((item) => item.bookStatus === 'no_book').length}</Title></Card>
          </SimpleGrid>
          <Table.ScrollContainer minWidth={1120}><Table striped highlightOnHover>
            <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Completion</Table.Th><Table.Th>Timeliness</Table.Th><Table.Th>Participation</Table.Th><Table.Th>Handwriting</Table.Th><Table.Th>Book</Table.Th><Table.Th>Question assessment</Table.Th><Table.Th>Remarks</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>{filteredSubmissions.map((row) => {
              const value = classworkRecords[row.student._id] ?? { completion: 'not_completed', timeliness: 'on_time', participation: 'did_work', handwriting: 'not_assessed', bookStatus: 'not_required', remarks: '' };
              return <Table.Tr key={row.student._id}>
                <Table.Td><Text fw={600} size="sm">{[row.student.firstName, row.student.middleName, row.student.lastName].filter(Boolean).join(' ')}</Text><Text size="xs" c="dimmed">{row.student.admissionNumber}</Text></Table.Td>
                <Table.Td><Select size="xs" w={145} value={value.completion} onChange={(v) => v && updateClassworkRecord(row.student._id, { completion: v })} data={[{value:'completed',label:'Completed'},{value:'partial',label:'Partially done'},{value:'not_completed',label:'Not completed'}]} /></Table.Td>
                <Table.Td><Select size="xs" w={120} value={value.timeliness} onChange={(v) => v && updateClassworkRecord(row.student._id, { timeliness: v })} data={[{value:'on_time',label:'On time'},{value:'late',label:'Late'},{value:'not_applicable',label:'N/A'}]} /></Table.Td>
                <Table.Td><Select size="xs" w={125} value={value.participation} onChange={(v) => v && updateClassworkRecord(row.student._id, { participation: v })} data={[{value:'did_work',label:'Did work'},{value:'did_not_work',label:'Did not work'},{value:'assisted',label:'With help'}]} /></Table.Td>
                <Table.Td><Select size="xs" w={145} value={value.handwriting} onChange={(v) => v && updateClassworkRecord(row.student._id, { handwriting: v })} data={[{value:'good',label:'Good'},{value:'satisfactory',label:'Satisfactory'},{value:'needs_improvement',label:'Needs improvement'},{value:'not_assessed',label:'Not assessed'}]} /></Table.Td>
                <Table.Td><Select size="xs" w={120} value={value.bookStatus} onChange={(v) => v && updateClassworkRecord(row.student._id, { bookStatus: v })} data={[{value:'has_book',label:'Has book'},{value:'no_book',label:'No book'},{value:'not_required',label:'N/A'}]} /></Table.Td>
                <Table.Td><Button size="xs" variant="light" disabled={!assignment.questions.some((question) => (question.assessmentCriteria ?? []).length > 0)} onClick={() => setSelectedObservationStudentId(row.student._id)}>Assess questions</Button><Text size="xs" c="dimmed">{(questionObservations[row.student._id] ?? []).length} questions recorded</Text></Table.Td>
                <Table.Td><TextInput size="xs" w={180} value={value.remarks} placeholder="Optional remark" onChange={(e) => updateClassworkRecord(row.student._id, { remarks: e.currentTarget.value })} /></Table.Td>
              </Table.Tr>;
            })}</Table.Tbody>
          </Table></Table.ScrollContainer>
          <Group justify="flex-end" mt="md"><Button loading={savingClasswork} onClick={() => void saveClassworkRegister()}>Save student records</Button></Group>
        </Card>
      )}
      <Modal opened={Boolean(selectedObservationStudentId)} onClose={() => setSelectedObservationStudentId(null)} title={(() => {
        const student = submissions.find((row) => row.student._id === selectedObservationStudentId)?.student;
        return student ? 'Question observations · ' + [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ') : 'Question observations';
      })()} size="xl" centered>
        {selectedObservationStudentId && assignment && <Stack gap="md">
          <Text size="sm" c="dimmed">Record what the student demonstrated for each question. These are observations, not automatic diagnoses or a single combined score.</Text>
          {assignment.questions.map((question, index) => {
            const saved = (questionObservations[selectedObservationStudentId] ?? []).find((item) => item.questionId === question.questionId);
            const criteria = question.assessmentCriteria ?? [];
            if (!criteria.length) return null;
            return <Card key={question.questionId} withBorder radius="md">
              <Group justify="space-between"><Text fw={600}>Question {index + 1}: {question.questionText}</Text><Badge>{(question.assessmentMode || 'write_only').replaceAll('_', ' ')}</Badge></Group>
              <SimpleGrid cols={{ base: 1, sm: 2 }} mt="sm">
                {criteria.map((criterion) => <Select key={criterion} label={criterionLabels[criterion] || criterion.replaceAll('_', ' ')} placeholder="Record observation"
                  data={criterionValueOptions[criterion] ?? [{ value: 'not_assessed', label: 'Not assessed' }]}
                  value={saved?.criterionResults[criterion] || null}
                  onChange={(value) => updateQuestionObservation(selectedObservationStudentId, question.questionId, criterion, value || '')} clearable />)}
              </SimpleGrid>
            </Card>;
          })}
          <Group justify="flex-end"><Button onClick={() => setSelectedObservationStudentId(null)}>Done</Button></Group>
        </Stack>}
      </Modal>

      {!loading && assignment && (
        <Card withBorder radius="lg">
          <Group justify="space-between" mb="md"><Title order={3}>Students · submissions and evaluation</Title><Badge variant="light">{filteredSubmissions.length} of {submissions.length} shown</Badge></Group>
          <SimpleGrid cols={{ base: 2, sm: 4 }} mb="md">
            <Card withBorder><Text size="xs" c="dimmed">Submitted</Text><Title order={3}>{submissionCounts.submitted}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Evaluated</Text><Title order={3}>{submissionCounts.evaluated}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Awaiting evaluation</Text><Title order={3}>{submissionCounts.awaiting}</Title></Card>
            <Card withBorder><Text size="xs" c="dimmed">Not submitted</Text><Title order={3}>{submissionCounts.missing}</Title></Card>
          </SimpleGrid>
          <SimpleGrid cols={{ base: 1, sm: 2 }} mb="md">
            <TextInput value={studentSearch} onChange={(event) => setStudentSearch(event.currentTarget.value)} placeholder="Search student name or admission number" />
            <Select clearable placeholder="All submission statuses" value={submissionStatusFilter} onChange={setSubmissionStatusFilter} data={[{value:'pending',label:'Not yet submitted (not due)'},{value:'missing',label:'Missing / overdue'},{value:'submitted',label:'Submitted · awaiting evaluation'},{value:'evaluated',label:'Evaluated'},{value:'late',label:'Submitted late'}]} />
          </SimpleGrid>
          <Table.ScrollContainer minWidth={780}>
            <Table striped highlightOnHover>
              <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Status</Table.Th><Table.Th>Attempts</Table.Th><Table.Th>Submitted</Table.Th><Table.Th>Actions</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                {filteredSubmissions.map((row) => (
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
              const grade = grades[question.questionId] ?? { marksAwarded: 0, feedback: '', weaknessTags: '', strengths: '', criterionResults: {} };
              const selectedOptions = question.options.filter((option) => answer?.selectedOptionKeys?.includes(option.key)).map((option) => option.text);
              const autoMarked = question.assessmentMode !== 'read_only' && ['mcq', 'true_false'].includes(question.questionType);
              return (
                <Card key={question.questionId} withBorder radius="md">
                  <Group justify="space-between" mb="xs"><Text fw={700}>Question {index + 1}: {question.questionText}</Text><Badge variant="light">{question.assessmentMode === 'read_only' ? 'Observation only' : question.marks + ' marks'}</Badge></Group>
                  {question.questionLatex && <Text size="sm" c="dimmed">{question.questionLatex}</Text>}
                  <Text size="xs" fw={700} c="dimmed" mt="sm">STUDENT ANSWER</Text>
                  <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>{selectedOptions.length ? selectedOptions.join(', ') : answer?.answerText || answer?.answerLatex || 'No answer text recorded'}</Text>
                  {answer?.attachmentUrl && <Text size="xs" c="blue">Attachment: {answer.attachmentUrl}</Text>}
                  {autoMarked && (
                    <Checkbox mt="sm" label="Use automatic marking when an answer key is available" checked={grade.useAutoMark} onChange={(event) => updateGrade(question.questionId, { useAutoMark: event.currentTarget.checked })} />
                  )}
                  {question.assessmentMode !== 'read_only' && !grade.useAutoMark && (
                    <NumberInput mt="md" label="Marks awarded" min={-question.negativeMarks} max={question.marks} value={grade.marksAwarded} onChange={(value) => updateGrade(question.questionId, { marksAwarded: typeof value === 'number' ? value : 0 })} />
                  )}
                  {(question.assessmentCriteria ?? []).length > 0 && <SimpleGrid cols={{ base: 1, sm: 2 }} mt="md">
                    {(question.assessmentCriteria ?? []).map((criterion) => <Select key={criterion} label={criterionLabels[criterion] || criterion.replaceAll('_', ' ')} placeholder="Record observation"
                      data={criterionValueOptions[criterion] ?? [{ value: 'not_assessed', label: 'Not assessed' }]}
                      value={grade.criterionResults?.[criterion] || null}
                      onChange={(value) => updateGrade(question.questionId, { criterionResults: { ...(grade.criterionResults ?? {}), [criterion]: value || '' } })} clearable />)}
                  </SimpleGrid>}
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
