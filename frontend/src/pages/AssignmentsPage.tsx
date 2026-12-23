import { useCallback, useEffect, useState } from 'react';
import {
  Badge, Button, Card, Checkbox, Group, MultiSelect, NumberInput,
  Select, SimpleGrid, Stack, Table, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { IconClipboardList, IconPlus, IconRefresh } from '@tabler/icons-react';
import api from '../lib/api';
import type { PaginatedResponse, SchoolClass } from '../types';

interface AcademicYearOption { _id: string; name: string; isCurrent?: boolean }
interface SubjectOption { _id: string; name: string; code: string }
interface PeriodOption { _id: string; periodNumber: number; startTime: string; endTime: string; sessionType: string }
interface CurriculumQuestionOption { _id: string; questionText: string; questionType: string; difficulty: string; marks: number }
interface AssignmentRow {
  _id: string;
  title: string;
  kind: 'classwork' | 'homework';
  status: 'draft' | 'published' | 'closed' | 'archived';
  classId: { className: string; section: string } | string;
  subjectId: { name: string; code: string } | string;
  periodId?: PeriodOption | string;
  sessionType?: string;
  dayOfWeek?: string;
  assignedAt: string;
  sessionDate?: string;
  dueAt?: string;
  totalMarks: number;
  questions: Array<{ questionId: string; questionText: string; marks: number }>;
}
interface ManualAssignmentQuestion {
  questionText: string; questionType: string; questionLatex?: string; marks: number;
  difficulty: string; assessmentMode: string; assessmentCriteria: string[];
}
interface AssignmentSummary {
  assigned: number; submitted: number; evaluated: number; awaitingEvaluation: number;
  missing: number; pending: number; late: number; completionRate: number; evaluationRate: number;
}

export function AssignmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [initialClassId] = useState(searchParams.get('classId'));
  const targetStudentId = searchParams.get('studentId');
  const supportTag = searchParams.get('supportTag');
  const supportWeaknessId = searchParams.get('supportWeaknessId');
  const supportInterventionId = searchParams.get('supportInterventionId');
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [periods, setPeriods] = useState<PeriodOption[]>([]);
  const [sessionType, setSessionType] = useState(searchParams.get('sessionType') || 'regular');
  const [periodId, setPeriodId] = useState<string | null>(() => searchParams.get('periodId'));
  const [questions, setQuestions] = useState<CurriculumQuestionOption[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [kind, setKind] = useState<'classwork' | 'homework'>(() => searchParams.get('kind') === 'classwork' ? 'classwork' : 'homework');

  useEffect(() => {
    const requestedKind = searchParams.get('kind');
    if (requestedKind === 'classwork' || requestedKind === 'homework') setKind(requestedKind);
  }, [searchParams]);
  const [title, setTitle] = useState(() => supportTag ? 'Learning support practice: ' + supportTag : '');
  const [instructions, setInstructions] = useState(() => supportTag ? 'Targeted individual practice for: ' + supportTag + '. Provide guided examples, then allow the student to practise independently. Record feedback and evaluate the work to review progress.' : '');
  const [classId, setClassId] = useState<string | null>(() => searchParams.get('classId'));
  const [subjectId, setSubjectId] = useState<string | null>(() => searchParams.get('subjectId'));
  const [academicYearId, setAcademicYearId] = useState<string | null>(null);
  const [sessionDate, setSessionDate] = useState(searchParams.get('date') || new Date().toISOString().slice(0, 10));
  const [dueAt, setDueAt] = useState('');
  const [questionIds, setQuestionIds] = useState<string[]>([]);
  const [manualQuestions, setManualQuestions] = useState<ManualAssignmentQuestion[]>([]);
  const [manualQuestionText, setManualQuestionText] = useState('');
  const [manualQuestionLatex, setManualQuestionLatex] = useState('');
  const [manualQuestionType, setManualQuestionType] = useState('short_answer');
  const [manualQuestionMarks, setManualQuestionMarks] = useState<number>(1);
  const [manualAssessmentMode, setManualAssessmentMode] = useState('write_only');
  const [manualAssessmentCriteria, setManualAssessmentCriteria] = useState<string[]>(['correctness', 'independence', 'handwriting']);
  const [allowLateSubmission, setAllowLateSubmission] = useState(false);
  const [maxAttempts, setMaxAttempts] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ assignment: AssignmentRow; data: AssignmentSummary } | null>(null);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<PaginatedResponse<AssignmentRow>>('/assignments', { params: { page: 1, limit: 100 } });
      setAssignments(data.data);
    } catch {
      notifications.show({ title: 'Assignments unavailable', message: 'Could not load assignment records.', color: 'red' });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    Promise.all([
      api.get<PaginatedResponse<SchoolClass>>('/classes', { params: { page: 1, limit: 100, isActive: true } }),
      api.get<PaginatedResponse<AcademicYearOption>>('/academic-years', { params: { page: 1, limit: 100 } }),
    ]).then(([classResponse, yearResponse]) => {
      setClasses(classResponse.data.data);
      setAcademicYears(yearResponse.data.data);
    }).catch(() => notifications.show({ title: 'Setup data unavailable', message: 'Could not load classes or academic years.', color: 'red' }));
    void loadAssignments();
  }, [loadAssignments]);

  useEffect(() => {
    if (!classId) {
      setSubjects([]);
      setPeriods([]);
      setPeriodId(null);
      setSubjectId(null);
      setAcademicYearId(null);
      return;
    }
    const selectedClass = classes.find((item) => item._id === classId);
    const matchingYear = academicYears.find((item) => item.name === selectedClass?.academicYear);
    setAcademicYearId(matchingYear?._id ?? null);
    setPeriodId(null);
    setSubjectId(classId === initialClassId ? searchParams.get('subjectId') : null);
    setQuestionIds([]);
    setLoadingSubjects(true);
    api.get<SubjectOption[]>('/academic-management/subjects', { params: { classId } })
      .then(({ data }) => setSubjects(data.filter((item) => item && item._id)))
      .catch(() => notifications.show({ title: 'Subjects unavailable', message: 'Could not load subjects for this class.', color: 'red' }))
      .finally(() => setLoadingSubjects(false));
  }, [classId, classes, academicYears, initialClassId, searchParams]);


  useEffect(() => {
    if (!academicYearId) {
      setPeriods([]);
      setPeriodId(null);
      return;
    }
    setPeriodId(null);
    api.get<PeriodOption[]>('/academic-management/periods', { params: { academicYearId, sessionType } })
      .then(({ data }) => {
        const activePeriods = data.filter((item) => item && item._id);
        setPeriods(activePeriods);
        const requestedPeriodId = searchParams.get('periodId');
        if (requestedPeriodId && activePeriods.some((item) => item._id === requestedPeriodId)) setPeriodId(requestedPeriodId);
      })
      .catch(() => {
        setPeriods([]);
        notifications.show({ title: 'Periods unavailable', message: 'Could not load periods for this academic year and session.', color: 'red' });
      });
  }, [academicYearId, sessionType, searchParams]);

  useEffect(() => {
    if (!classId || !subjectId) {
      setQuestions([]);
      setQuestionIds([]);
      return;
    }
    setLoadingQuestions(true);
    api.get<PaginatedResponse<CurriculumQuestionOption>>('/questions', {
      params: { page: 1, limit: 100, classId, subjectId, status: 'published' },
    }).then(({ data }) => {
      setQuestions(data.data);
      setQuestionIds([]);
    }).catch(() => {
      setQuestions([]);
      notifications.show({ title: 'Question bank unavailable', message: 'Could not load published questions.', color: 'red' });
    }).finally(() => setLoadingQuestions(false));
  }, [classId, subjectId]);

  const createAssignment = async (publishNow: boolean) => {
    if (!title.trim() || !classId || !subjectId || !academicYearId || !periodId || (kind === 'homework' && questionIds.length === 0 && manualQuestions.length === 0)) {
      notifications.show({ title: 'Complete the assignment details', message: 'Choose a title, class, subject and timetable period. Homework also requires a published question.', color: 'red' });
      return;
    }
    if (kind === 'homework' && !dueAt) {
      notifications.show({ title: 'Due date required', message: 'Choose a homework due date.', color: 'red' });
      return;
    }
    const payload: Record<string, unknown> = {
      title: title.trim(), instructions: instructions.trim() || undefined,
      classId, subjectId, academicYearId, questionIds, manualQuestions, periodId, sessionType,
      ...(targetStudentId ? { studentIds: [targetStudentId] } : {}),
      ...(supportWeaknessId ? { supportWeaknessId } : {}),
      ...(supportInterventionId ? { supportInterventionId } : {}),
      dayOfWeek: new Date(sessionDate + 'T00:00:00.000Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }).toLowerCase(),
      assignedAt: new Date(sessionDate + 'T00:00:00.000Z').toISOString(), allowLateSubmission, maxAttempts,
    };
    if (kind === 'classwork') payload.sessionDate = new Date(sessionDate + 'T00:00:00.000Z').toISOString();
    else payload.dueAt = new Date(dueAt + 'T23:59:00').toISOString();

    setSaving(true);
    try {
      const { data: created } = await api.post<AssignmentRow>('/assignments/' + kind, payload);
      if (publishNow) await api.patch('/assignments/' + created._id + '/publish');
      notifications.show({
        title: publishNow ? 'Assignment published' : 'Draft saved',
        message: publishNow ? 'Students and eligible parents have been notified.' : 'You can publish this assignment when ready.',
        color: 'green',
      });
      setTitle('');
      setInstructions('');
      setQuestionIds([]);
      setManualQuestions([]);
      setManualQuestionText('');
      setManualQuestionLatex('');
      await loadAssignments();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({
        title: 'Could not save assignment',
        message: Array.isArray(message) ? message.join(', ') : message || 'Check your class, subject and question selections.',
        color: 'red',
      });
    } finally { setSaving(false); }
  };

  const publishAssignment = async (assignment: AssignmentRow) => {
    setPublishingId(assignment._id);
    try {
      await api.patch('/assignments/' + assignment._id + '/publish');
      notifications.show({ title: 'Assignment published', message: 'Students have been notified.', color: 'green' });
      await loadAssignments();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not publish assignment', message: response.response?.data?.message || 'Please check the assignment details.', color: 'red' });
    } finally { setPublishingId(null); }
  };

  const loadSummary = async (assignment: AssignmentRow) => {
    try {
      const { data } = await api.get<AssignmentSummary>('/responses/' + assignment._id + '/summary');
      setSummary({ assignment, data });
    } catch {
      notifications.show({ title: 'Summary unavailable', message: 'Could not load the submission summary.', color: 'red' });
    }
  };

  const visibleAssignments = assignments.filter((item) => item.kind === kind);
  const classOptions = classes.map((item) => ({ value: item._id, label: item.className + ' · ' + item.section + ' · ' + item.academicYear }));
  const subjectOptions = subjects.map((item) => ({ value: item._id, label: item.name + ' (' + item.code + ')' }));
  const questionOptions = questions.map((item) => ({
    value: item._id,
    label: item.questionText.slice(0, 100) + ' · ' + item.marks + ' marks · ' + item.difficulty,
  }));

  return (
    <div className="page">
      {targetStudentId && <Card withBorder mb="md"><Badge color="blue">Individual learning support</Badge><Text size="sm" mt="xs">This activity will be assigned only to the selected student. Select the correct class, subject and timetable period before publishing.</Text></Card>}
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Teaching & assessment</Text><Title order={2}>{searchParams.get('kind') === 'classwork' ? 'Classwork activities' : searchParams.get('kind') === 'homework' ? 'Homework activities' : 'Classwork & homework'}</Title></div>
        <Button leftSection={<IconRefresh size={16} />} variant="light" onClick={() => void loadAssignments()}>Refresh</Button>
      </div>

      <Card withBorder radius="lg" mb="lg">
        <Group justify="space-between" mb="md">
          <div><Title order={3}>Create an assignment</Title><Text size="sm" c="dimmed">Choose a class, subject and published questions.</Text></div>
          <IconClipboardList size={24} />
        </Group>
        <Stack gap="md">
          <Group grow>
            <Select label="Activity type" value={kind} disabled={Boolean(supportWeaknessId)} onChange={(value) => value && setKind(value as 'classwork' | 'homework')} data={[{ value: 'classwork', label: 'Classwork' }, { value: 'homework', label: 'Homework' }]} />
            <TextInput label="Title" placeholder="e.g. Fractions practice" value={title} onChange={(event) => setTitle(event.currentTarget.value)} />
          </Group>
          <Textarea label="Instructions (optional)" value={instructions} onChange={(event) => setInstructions(event.currentTarget.value)} minRows={2} />
          <Group grow>
            <Select label="Class & section" placeholder="Select class" searchable data={classOptions} value={classId} onChange={setClassId} />
            <Select label="Subject" placeholder={loadingSubjects ? 'Loading subjects…' : 'Select subject'} searchable data={subjectOptions} value={subjectId} onChange={setSubjectId} disabled={!classId || loadingSubjects} />
            <Select label="Academic year" placeholder="Select academic year" data={academicYears.map((year) => ({ value: year._id, label: year.name }))} value={academicYearId} onChange={setAcademicYearId} />
          </Group>
          <Group grow>
            <Select label="Teaching session" value={sessionType} onChange={(value) => value && setSessionType(value)} data={[
              { value: 'morning_coaching', label: 'Morning coaching' },
              { value: 'regular', label: 'Regular school' },
              { value: 'evening_coaching', label: 'Evening coaching' },
            ]} />
            <Select label="Period" placeholder={periods.length ? 'Select period' : 'No active periods'} searchable data={periods.map((item) => ({ value: item._id, label: 'Period ' + item.periodNumber + ' · ' + item.startTime + '–' + item.endTime }))} value={periodId} onChange={setPeriodId} disabled={!academicYearId || !periods.length} />
          </Group>
          {kind === 'classwork'
            ? <TextInput type="date" label="Class session date" value={sessionDate} onChange={(event) => setSessionDate(event.currentTarget.value)} />
            : <Group grow><TextInput type="date" label="Homework assigned date" value={sessionDate} onChange={(event) => setSessionDate(event.currentTarget.value)} /><TextInput type="date" label="Homework due date" value={dueAt} onChange={(event) => setDueAt(event.currentTarget.value)} min={sessionDate} /></Group>}
          <Text size="xs" c="dimmed">The selected period must match the published timetable for this class and weekday. Homework is linked to the period on which it is assigned.</Text>
          <MultiSelect
            label={kind === 'classwork' ? 'Questions (optional for classwork)' : 'Published questions'}
            placeholder={loadingQuestions ? 'Loading questions…' : 'Choose one or more questions'}
            data={questionOptions} value={questionIds} onChange={setQuestionIds}
            searchable clearable disabled={!subjectId || loadingQuestions}
            nothingFoundMessage="No published questions for this class and subject."
            maxDropdownHeight={260}
          />
          <Card withBorder radius="md">
            <Group justify="space-between" mb="sm"><Text fw={600}>Add questions manually</Text><Badge variant="light">{manualQuestions.length} added</Badge></Group>
            <Stack gap="sm">
              <Textarea label="Question or activity" value={manualQuestionText} onChange={(event) => setManualQuestionText(event.currentTarget.value)} minRows={2} />
              <Group grow>
                <Select label="Format" value={manualQuestionType} onChange={(value) => value && setManualQuestionType(value)} data={[
                  { value: 'short_answer', label: 'Short answer' }, { value: 'long_answer', label: 'Long answer' },
                  { value: 'mathematical', label: 'Mathematical' }, { value: 'fill_blank', label: 'Fill in the blank' },
                  { value: 'diagram', label: 'Diagram-based' }, { value: 'practical', label: 'Practical' },
                ]} />
                <NumberInput label="Marks" min={1} max={1000} value={manualQuestionMarks} onChange={(value) => setManualQuestionMarks(typeof value === 'number' ? value : 1)} />
                <Select label="Assessment mode" value={manualAssessmentMode} onChange={(value) => {
                  if (!value) return;
                  setManualAssessmentMode(value);
                  setManualAssessmentCriteria(value === 'read_only' ? ['memorization', 'meaning', 'fluency']
                    : value === 'write_only' ? ['correctness', 'independence', 'handwriting']
                    : ['meaning', 'fluency', 'correctness', 'independence', 'handwriting']);
                }} data={[{ value: 'read_only', label: 'Read only' }, { value: 'write_only', label: 'Write only' }, { value: 'both', label: 'Both' }]} />
              </Group>
              <Textarea label="Mathematical expression (LaTeX, optional)" value={manualQuestionLatex} onChange={(event) => setManualQuestionLatex(event.currentTarget.value)} minRows={1} />
              <MultiSelect label="Assessment criteria" data={[
                { value: 'memorization', label: 'Memorization' }, { value: 'meaning', label: 'Meaning' },
                { value: 'fluency', label: 'Fluency' }, { value: 'pronunciation', label: 'Pronunciation' },
                { value: 'recall', label: 'Recall' }, { value: 'correctness', label: 'Correctness' },
                { value: 'independence', label: 'Independence / help required' }, { value: 'working_steps', label: 'Working steps' },
                { value: 'handwriting', label: 'Handwriting' }, { value: 'letter_formation', label: 'Letter formation' },
                { value: 'spacing', label: 'Spacing' }, { value: 'alignment', label: 'Alignment' },
                { value: 'presentation', label: 'Presentation' },
              ]} value={manualAssessmentCriteria} onChange={setManualAssessmentCriteria} searchable />
              <Group justify="flex-end"><Button leftSection={<IconPlus size={15} />} disabled={!manualQuestionText.trim()} onClick={() => {
                setManualQuestions((items) => [...items, { questionText: manualQuestionText.trim(), questionLatex: manualQuestionLatex.trim() || undefined,
                  questionType: manualQuestionType, marks: manualQuestionMarks, difficulty: 'medium', assessmentMode: manualAssessmentMode,
                  assessmentCriteria: manualAssessmentCriteria }]);
                setManualQuestionText(''); setManualQuestionLatex('');
              }}>Add to question list</Button></Group>
            </Stack>
            {manualQuestions.length > 0 && <Table mt="md" striped withTableBorder>
              <Table.Thead><Table.Tr><Table.Th>#</Table.Th><Table.Th>Question</Table.Th><Table.Th>Format</Table.Th><Table.Th>Marks</Table.Th><Table.Th>Assessment</Table.Th><Table.Th /></Table.Tr></Table.Thead>
              <Table.Tbody>{manualQuestions.map((question, index) => <Table.Tr key={index}>
                <Table.Td>{index + 1}</Table.Td><Table.Td><Text size="sm" lineClamp={2}>{question.questionText}</Text></Table.Td>
                <Table.Td>{question.questionType.replaceAll('_', ' ')}</Table.Td><Table.Td>{question.marks}</Table.Td>
                <Table.Td>{question.assessmentMode.replaceAll('_', ' ')}</Table.Td>
                <Table.Td><Button size="xs" color="red" variant="subtle" onClick={() => setManualQuestions((items) => items.filter((_, itemIndex) => itemIndex !== index))}>Remove</Button></Table.Td>
              </Table.Tr>)}</Table.Tbody>
            </Table>}
          </Card>
          <Group grow>
            <NumberInput label="Maximum attempts" min={1} max={10} value={maxAttempts} onChange={(value) => setMaxAttempts(typeof value === 'number' ? value : 1)} />
            <Checkbox mt="xl" label="Allow late submissions" checked={allowLateSubmission} onChange={(event) => setAllowLateSubmission(event.currentTarget.checked)} />
          </Group>
          <Group justify="flex-end">
            <Button variant="default" loading={saving} onClick={() => void createAssignment(false)}>Save draft</Button>
            <Button leftSection={<IconPlus size={16} />} loading={saving} onClick={() => void createAssignment(true)}>Create & publish</Button>
          </Group>
        </Stack>
      </Card>

      <Card withBorder radius="lg">
        <Group justify="space-between" mb="md"><Title order={3}>{kind === 'homework' ? 'Homework register' : 'Classwork register'}</Title><Badge variant="light">{visibleAssignments.length} shown</Badge></Group>
        <Table.ScrollContainer minWidth={760}>
          <Table striped highlightOnHover>
            <Table.Thead><Table.Tr><Table.Th>Assignment</Table.Th><Table.Th>Class</Table.Th><Table.Th>Subject</Table.Th><Table.Th>Type</Table.Th><Table.Th>Status</Table.Th><Table.Th>Period</Table.Th><Table.Th>Due / session</Table.Th><Table.Th>Actions</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {visibleAssignments.map((item) => {
                const className = typeof item.classId === 'string' ? item.classId : item.classId.className + ' ' + item.classId.section;
                const subjectName = typeof item.subjectId === 'string' ? item.subjectId : item.subjectId.name;
                return (
                  <Table.Tr key={item._id}>
                    <Table.Td><Text fw={600} size="sm">{item.title}</Text><Text size="xs" c="dimmed">{item.questions?.length ?? 0} questions · {item.totalMarks} marks</Text></Table.Td>
                    <Table.Td>{className}</Table.Td><Table.Td>{subjectName}</Table.Td>
                    <Table.Td><Badge variant="light">{item.kind}</Badge></Table.Td>
                    <Table.Td><Badge color={item.status === 'published' ? 'green' : item.status === 'draft' ? 'yellow' : 'gray'}>{item.status}</Badge></Table.Td>
                    <Table.Td>{typeof item.periodId === 'object' && item.periodId ? 'P' + item.periodId.periodNumber + ' · ' + item.periodId.startTime : '—'}<Text size="xs" c="dimmed">{item.dayOfWeek || ''} · {item.sessionType || ''}</Text></Table.Td><Table.Td>{item.dueAt ? new Date(item.dueAt).toLocaleDateString() : item.sessionDate ? new Date(item.sessionDate).toLocaleDateString() : '—'}</Table.Td>
                    <Table.Td><Group gap="xs">
                      {item.status === 'draft' && <Button size="xs" loading={publishingId === item._id} onClick={() => void publishAssignment(item)}>Publish</Button>}
                      {item.status !== 'draft' && <Button size="xs" variant="light" onClick={() => navigate('/assignments/' + item._id + '/submissions')}>Submissions</Button>}
                      {item.status !== 'draft' && <Button size="xs" variant="subtle" onClick={() => void loadSummary(item)}>Summary</Button>}
                    </Group></Table.Td>
                  </Table.Tr>
                );
              })}
              {!assignments.length && !loading && <Table.Tr><Table.Td colSpan={8}><Text c="dimmed" ta="center">{'No ' + kind + ' activities found for this selection.'}</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>

      {summary && (
        <Card withBorder radius="lg" mt="lg">
          <Group justify="space-between" mb="md"><Title order={3}>{summary.assignment.title} · Submission summary</Title><Button size="xs" variant="subtle" onClick={() => setSummary(null)}>Close</Button></Group>
          <SimpleGrid cols={{ base: 2, sm: 4 }}>
            <div><Text size="xs" c="dimmed">Assigned</Text><Title order={3}>{summary.data.assigned}</Title></div>
            <div><Text size="xs" c="dimmed">Submitted</Text><Title order={3}>{summary.data.submitted}</Title></div>
            <div><Text size="xs" c="dimmed">Awaiting evaluation</Text><Title order={3}>{summary.data.awaitingEvaluation}</Title></div>
            <div><Text size="xs" c="dimmed">Missing</Text><Title order={3}>{summary.data.missing}</Title></div>
          </SimpleGrid>
        </Card>
      )}
    </div>
  );
}
