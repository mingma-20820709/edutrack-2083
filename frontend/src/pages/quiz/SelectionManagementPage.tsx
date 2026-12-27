import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Group, Loader, NumberInput, SegmentedControl, SimpleGrid, Stack, Table, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import api from '../../lib/api';
import { markQuizWorkspaceSaved } from '../../lib/quizWorkspace';
import type { Quiz, QuizQuestionSnapshot } from '../../types';

type Row = { studentId: string; name: string; rollNumber: number | null; className: string; section: string; marks: number; hasMarks?: boolean; attemptStatus: string; rank: number | null; questionSet?: string | null; qualified?: boolean; attendanceStatus?: string; admissionNumber?: string };
type SetData = { name: string; questionIds: string[] };
type TimetableSlot = { dayOfWeek?: string; periodNumber?: number; startTime?: string; endTime?: string; className?: string; section?: string; subjectName?: string };
type SelectionQuiz = Quiz & {
  topics?: string[];
  curriculumUnits?: string[];
  curriculumLessons?: string[];
  curriculumDetails?: Array<{ unitTitle: string; unitOrder?: number; lessonTitle: string; topics: string[] }>;
  participantCount?: number;
  timetableSlot?: TimetableSlot;
  selectionAssessment?: {
    mode?: 'online' | 'paper'; topics?: string[]; studentIds?: string[]; questionCount?: number; questionPool?: QuizQuestionSnapshot[];
    variantQuestionIds?: string[][]; paperResults?: Array<{ studentId: string; marks: number; absent?: boolean }>;
    qualifiedStudentIds?: string[]; qualifiedAt?: string;
  };
};

export function SelectionManagementPage() {
  const { quizId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const backPath = location.pathname.startsWith('/quiz-workspace/') ? `/quiz-workspace/${quizId}/dashboard` : '/quiz/manage';
  const [quiz, setQuiz] = useState<SelectionQuiz | null>(null);
  const [roster, setRoster] = useState<Row[]>([]);
  const [mode, setMode] = useState<'online' | 'paper'>('online');
  const [topics, setTopics] = useState<string[]>([]);
  const students = roster.map((row) => row.studentId);
  const [count, setCount] = useState(20);
  const [sets, setSets] = useState<SetData[]>([]);
  const [pin, setPin] = useState('');
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [qualifying, setQualifying] = useState(false);
  const [attendanceDate, setAttendanceDate] = useState('');
  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const [questionPool, setQuestionPool] = useState<QuizQuestionSnapshot[]>([]);
  const [questionPoolLoading, setQuestionPoolLoading] = useState(false);

  const sourcePool = quiz?.selectionAssessment?.questionPool;
  const questions = (questionPool.length ? questionPool : sourcePool?.length ? sourcePool : quiz?.questions ?? []) as Array<QuizQuestionSnapshot & { topic?: string; lessonName?: string; unitName?: string; curriculumTopicTitle?: string; curriculumLessonTitle?: string; curriculumUnitTitle?: string }>;
  const pool = useMemo(() => {
    if (!topics.length) return questions;
    const selected = new Set(topics.map((value) => value.trim().toLocaleLowerCase()));
    return questions.filter((question) => [question.topic, question.lessonName, question.unitName, question.curriculumTopicTitle, question.curriculumLessonTitle, question.curriculumUnitTitle]
      .some((value) => value && selected.has(value.trim().toLocaleLowerCase())));
  }, [questions, topics]);
  const questionMap = useMemo(() => new Map(questions.map((question) => [question.questionId, question])), [questions]);
  const total = pool.slice(0, count).reduce((sum, question) => sum + question.marks, 0);
  const targetQualified = Math.max(0, Number(quiz?.participantCount ?? 0));
  const rankedRows = useMemo(() => {
    const scored = roster.map((row) => {
      const raw = marks[row.studentId] ?? (row.hasMarks ? String(row.marks) : '');
      const score = raw.trim() === '' ? null : Number(raw);
      return { ...row, liveMarks: score !== null && Number.isFinite(score) ? score : null };
    }).sort((a, b) => {
      if (a.liveMarks === null && b.liveMarks !== null) return 1;
      if (a.liveMarks !== null && b.liveMarks === null) return -1;
      return (b.liveMarks ?? -1) - (a.liveMarks ?? -1) || (a.rollNumber ?? Number.MAX_SAFE_INTEGER) - (b.rollNumber ?? Number.MAX_SAFE_INTEGER) || a.name.localeCompare(b.name);
    });
    return scored.map((row, index) => ({ ...row, liveRank: row.liveMarks === null ? null : index + 1 }));
  }, [roster, marks]);
  const timetable = quiz?.timetableSlot;
  const classSection = [timetable?.className || quiz?.className, timetable?.section || quiz?.section].filter(Boolean).join(' ');
  const periodText = timetable?.periodNumber
    ? `Period ${timetable.periodNumber}${timetable.startTime && timetable.endTime ? ` · ${timetable.startTime}–${timetable.endTime}` : ''}`
    : 'Not linked';

  const load = async () => {
    setLoading(true);
    try {
      const [quizResponse, rosterResponse] = await Promise.all([
        api.get<SelectionQuiz>(`/quiz/quizzes/${quizId}`),
        api.get<{ rows: Row[] }>(`/quiz/quizzes/${quizId}/selection-roster`),
      ]);
      setQuestionPoolLoading(true);
      const questionPoolResponse = await api.get<{ count: number; questions: QuizQuestionSnapshot[] }>(`/quiz/quizzes/${quizId}/selection-question-pool`).catch(() => null);
      const currentQuiz = quizResponse.data;
      setQuiz(currentQuiz);
      setRoster(rosterResponse.data.rows ?? []);
      setQuestionPool(questionPoolResponse?.data.questions ?? currentQuiz.selectionAssessment?.questionPool ?? currentQuiz.questions ?? []);
      setAttendanceDate((rosterResponse.data as { attendanceDate?: string }).attendanceDate ?? '');
      setAttendanceMarked(Boolean((rosterResponse.data as { attendanceMarked?: boolean }).attendanceMarked));
      const config = currentQuiz.selectionAssessment;
      setTopics(config?.topics?.length ? config.topics : currentQuiz.topics ?? []);
      if (!config?.questionCount) setCount(Math.max(1, Math.min(20, questionPoolResponse?.data.count ?? currentQuiz.questions?.length ?? 1)));
      if (config?.mode) setMode(config.mode);
      if (config?.questionCount) setCount(config.questionCount);
      if (config?.variantQuestionIds?.length === 4) {
        setSets(config.variantQuestionIds.map((ids, index) => ({ name: ['A', 'B', 'C', 'D'][index], questionIds: ids.map(String) })));
      }
      setMarks(Object.fromEntries((config?.paperResults ?? []).map((result) => [result.studentId, String(result.marks)])));
    } catch {
      notifications.show({ title: 'Could not load selection', message: 'Check the quiz and organizer permissions.', color: 'red' });
    } finally {
      setQuestionPoolLoading(false);
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [quizId]);

  useEffect(() => {
    if (mode !== 'online' || sets.length === 0) return;
    const timer = window.setInterval(() => {
      void api.get<{ rows: Row[] }>(`/quiz/quizzes/${quizId}/selection-roster`)
        .then(({ data }) => setRoster(data.rows ?? []))
        .catch(() => {});
    }, 5000);
    return () => window.clearInterval(timer);
  }, [quizId, mode, sets.length]);

  const generate = async () => {
    if (pool.length === 0) {
      notifications.show({ title: 'No matching questions found', message: 'No approved questions were found in the configured question bank for this subject, class and curriculum scope. Check the question source and topic filters.', color: 'yellow' });
      return;
    }
    if (count < 1 || count > pool.length) {
      notifications.show({ title: 'Check question count', message: `Enter a question count between 1 and ${pool.length}.`, color: 'yellow' });
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put<{ sets: SetData[] }>(`/quiz/quizzes/${quizId}/selection-assessment`, {
        mode, topics, studentIds: students, questionCount: count,
        questionIds: pool.slice(0, count).map((question) => question.questionId),
      });
      setSets(data.sets);
      if (mode === 'online') {
        const pinResponse = await api.post<{ pin: string }>(`/quiz/quizzes/${quizId}/access-pin`);
        setPin(pinResponse.data.pin);
      }
      markQuizWorkspaceSaved(quizId);
      notifications.show({ title: 'Four sets generated', message: 'The configured quiz topics are used automatically; question order is shuffled across sets.', color: 'green' });
      await load();
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
      notifications.show({ title: 'Generation failed', message: Array.isArray(message) ? message.join(', ') : message || 'Try again.', color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const regeneratePin = async () => {
    try {
      const { data } = await api.post<{ pin: string }>(`/quiz/quizzes/${quizId}/access-pin`);
      setPin(data.pin);
      notifications.show({ title: 'New selection code generated', message: 'The previous code is now invalid. Share this new code with every selected student.', color: 'green' });
    } catch {
      notifications.show({ title: 'Could not generate code', message: 'Check the online selection schedule and try again.', color: 'red' });
    }
  };

  const rankAndQualify = async () => {
    const missingMarks = students.filter((studentId) => marks[studentId] === undefined || marks[studentId].trim() === '');
    if (missingMarks.length) {
      notifications.show({ title: 'Marks are incomplete', message: `Enter obtained marks or mark absent for all students. ${missingMarks.length} result(s) remain.`, color: 'yellow' });
      return;
    }
    setQualifying(true);
    try {
      await api.post(`/quiz/quizzes/${quizId}/selection-assessment/paper-marks`, {
        results: students.map((studentId) => ({
          studentId,
          marks: Number(marks[studentId] || 0),
          absent: false,
        })),
      });
      const { data } = await api.post<{ qualifiedStudentIds: string[]; qualifiedCount: number; targetCount: number }>(
        `/quiz/quizzes/${quizId}/selection-assessment/qualify`,
      );
      markQuizWorkspaceSaved(quizId);
      notifications.show({
        title: 'Ranking and qualification complete',
        message: `${data.qualifiedCount} student(s) qualified from the top ${data.targetCount} places.`,
        color: 'green',
      });
      await load();
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
      notifications.show({ title: 'Could not qualify students', message: Array.isArray(message) ? message.join(', ') : message || 'Save every student’s marks first.', color: 'red' });
    } finally {
      setQualifying(false);
    }
  };

  if (loading) return <Group justify="center" p="xl"><Loader /></Group>;
  if (!quiz) return <Alert color="red">Quiz not found.</Alert>;

  return (
    <Stack gap="lg">
      <div>
        <Button variant="subtle" px={0} onClick={() => navigate(backPath)}>← Quiz Management</Button>
        <Title order={2}>Selection management</Title>
        <Text c="dimmed">{quiz.title}</Text>
      </div>

      <Card withBorder p="md">
        <Stack gap="sm">
          <Title order={4}>Quiz setup (from quiz creation)</Title>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <div><Text size="xs" c="dimmed" fw={700}>CLASS & SECTION</Text><Text fw={600}>{classSection || 'Not linked'}</Text></div>
            <div><Text size="xs" c="dimmed" fw={700}>SCHOOL DAY</Text><Text fw={600}>{timetable?.dayOfWeek ? timetable.dayOfWeek.charAt(0).toUpperCase() + timetable.dayOfWeek.slice(1) : 'Not linked'}</Text></div>
            <div><Text size="xs" c="dimmed" fw={700}>PERIOD & TIME</Text><Text fw={600}>{periodText}</Text></div>
            <div><Text size="xs" c="dimmed" fw={700}>SUBJECT</Text><Text fw={600}>{quiz.subject || timetable?.subjectName || 'Not specified'}</Text></div>
          </SimpleGrid>
          <div>
            <Text size="xs" c="dimmed" fw={700} mb={4}>CURRICULUM BREAKDOWN · CHAPTER → LESSON → TOPICS</Text>
            {quiz.curriculumDetails?.length ? <Stack gap="xs">
              {quiz.curriculumDetails.map((detail, index) => <Card key={`${detail.unitTitle}-${detail.lessonTitle}-${index}`} withBorder padding="sm" radius="md">
                <Text size="sm" fw={700}>{detail.unitOrder ? `Unit ${detail.unitOrder} · ` : ''}{detail.unitTitle}</Text>
                <Text size="sm" fw={600} mt={4}>{detail.lessonTitle}</Text>
                {detail.topics.length ? <Group gap={6} mt={6}>{detail.topics.map((topic, topicIndex) => <Badge key={`${topic}-${topicIndex}`} variant="outline" color="blue">{topic}</Badge>)}</Group> : <Text size="xs" c="dimmed">No individual topics selected for this lesson.</Text>}
              </Card>)}
            </Stack> : <Stack gap={4}>
              <Text size="sm">Units / chapters: {quiz.curriculumUnits?.join(', ') || 'Not specified'}</Text>
              <Text size="sm">Lessons: {quiz.curriculumLessons?.join(', ') || 'Not specified'}</Text>
              <Text size="sm">Topics: {topics.join(', ') || 'Not specified'}</Text>
            </Stack>}
          </div>
          <Text size="xs" c="dimmed">All timetable and curriculum details are read-only and inherited from quiz creation.</Text>
        </Stack>
      </Card>

      <Card withBorder p="md">
        <Stack>
          <Title order={4}>1. Selection setup</Title>
          <SegmentedControl fullWidth value={mode} onChange={(value) => {
            setMode(value as 'online' | 'paper'); setSets([]); setPin('');
            if (value === 'paper') void api.delete(`/quiz/quizzes/${quizId}/access-pin`).catch(() => {});
          }} data={[{ label: 'Online selection', value: 'online' }, { label: 'Paper-based selection', value: 'paper' }]} />
          <Text size="sm" c="dimmed">{mode === 'online' ? 'One shared code for all selected students. Each student signs in and enters the code before starting.' : 'Generate four printable papers and enter each student’s obtained marks.'}</Text>
          <Alert color={attendanceMarked ? 'teal' : 'yellow'} title={attendanceMarked ? 'Attendance register loaded' : 'Attendance has not been marked'}>
            {attendanceDate ? `Attendance date: ${attendanceDate}. ` : ''}{roster.length} student(s) marked present are eligible. Absent and leave students are excluded automatically.
          </Alert>
          {questionPoolLoading ? <Group gap="xs"><Loader size="sm"/><Text size="sm" c="dimmed">Searching the configured question bank…</Text></Group> : <Alert color={pool.length ? 'teal' : 'yellow'} title={pool.length ? 'Question bank connected' : 'No matching questions found'}>{pool.length ? `${pool.length} approved question(s) are available from the configured ${quiz.questionSource?.replaceAll('_', ' ') || 'question'} source and curriculum scope.` : 'The selection page searched the configured question bank but found no approved questions matching this quiz. Check the subject, class, curriculum topics and question source.'}</Alert>}
          <NumberInput label="Question count" min={1} max={Math.max(1, pool.length)} value={count} disabled={questionPoolLoading || pool.length === 0} onChange={(value) => { setCount(typeof value === 'number' ? value : 1); setSets([]); setPin(''); }} />
          <Group justify="space-between">
            <Text size="sm" c="dimmed">{pool.length} matching questions · {total} marks</Text>
            <Button loading={saving} disabled={questionPoolLoading || pool.length === 0} onClick={() => void generate()}>Generate four sets</Button>
          </Group>
        </Stack>
      </Card>

      {sets.length > 0 && (
        <Card withBorder p="md">
          <Group justify="space-between"><Title order={4}>Generated question sets</Title><Badge color="green">Same questions · shuffled order</Badge></Group>
          <Group grow mt="sm">{sets.map((set) => <Card withBorder key={set.name}><Title order={3} ta="center">Set {set.name}</Title><Text size="xs" ta="center">{set.questionIds.length} questions</Text></Card>)}</Group>
          {mode === 'online' ? (
            <Alert color="teal" mt="md" title="Shared selection code">
              <Title order={2} ta="center" ff="monospace">{pin || 'Code hidden after reload'}</Title>
              <Text ta="center" size="sm">Share this same code with every selected student.</Text>
              <Group justify="center" mt="sm">
                <Button onClick={() => void regeneratePin()}>{pin ? 'Generate new code' : 'Generate shared code'}</Button>
                <Button variant="light" disabled={!pin} onClick={() => void navigator.clipboard?.writeText(pin)}>Copy code</Button>
              </Group>
            </Alert>
          ) : (
            <Stack mt="md">
              <Group justify="space-between"><Title order={4}>Printable question papers</Title><Button onClick={() => window.print()}>Print all four sets</Button></Group>
              <div className="selection-print-area">
                {sets.map((set) => <section className="selection-print-set" key={set.name}>
                  <Title order={2}>Selection Test · Set {set.name}</Title>
                  <Text>{quiz.title} · {count} questions · {total} marks</Text>
                  {set.questionIds.map((id, index) => {
                    const question = questionMap.get(id);
                    return question ? <div key={id} style={{ margin: '18px 0', breakInside: 'avoid' }}>
                      <Text fw={600}>{index + 1}. {question.text} ({question.marks})</Text>
                      {question.options?.map((option, optionIndex) => <Text ml="md" key={optionIndex}>{String.fromCharCode(65 + optionIndex)}. {option.text}</Text>)}
                    </div> : null;
                  })}
                </section>)}
              </div>
            </Stack>
          )}
        </Card>
      )}

      {roster.length > 0 && (
        <Card withBorder p="md">
          <Group justify="space-between" mb="sm">
            <div><Title order={4}>Eligible students & selection ranking</Title><Text size="xs" c="dimmed">{mode === 'paper' ? `Enter marks out of ${total}; ranking updates automatically as you type.` : 'Online attempts and rankings refresh automatically.'}</Text></div>
            <Group gap="xs"><Badge color="teal">{roster.length} present</Badge><Button size="xs" variant="light" onClick={() => void load()}>Refresh attendance</Button></Group>
          </Group>
          <Table.ScrollContainer minWidth={850}>
            <Table striped highlightOnHover>
              <Table.Thead><Table.Tr><Table.Th>Rank</Table.Th><Table.Th>Roll</Table.Th><Table.Th>Student</Table.Th><Table.Th>Attendance</Table.Th><Table.Th>Set</Table.Th><Table.Th>Obtained marks / {total}</Table.Th><Table.Th>Qualification</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{rankedRows.map((row) => {
                const value = marks[row.studentId] ?? (row.hasMarks ? String(row.marks) : '');
                const qualified = row.liveRank !== null && row.liveRank !== undefined && row.liveRank <= targetQualified;
                return <Table.Tr key={row.studentId}>
                  <Table.Td>{row.liveRank ? `#${row.liveRank}` : '—'}</Table.Td>
                  <Table.Td>{row.rollNumber ?? '—'}</Table.Td>
                  <Table.Td><Text fw={500}>{row.name}</Text><Text size="xs" c="dimmed">{row.className} {row.section}</Text></Table.Td>
                  <Table.Td><Badge color={row.attendanceStatus === 'late' ? 'yellow' : 'green'}>{row.attendanceStatus === 'late' ? 'Late' : 'Present'}</Badge></Table.Td>
                  <Table.Td>{row.questionSet ?? '—'}</Table.Td>
                  <Table.Td>{mode === 'paper' && sets.length > 0 ? <TextInput type="number" min={0} max={total} value={value} onChange={(event) => setMarks((old) => ({ ...old, [row.studentId]: event.currentTarget.value }))} placeholder="Enter marks" /> : row.hasMarks ? row.marks : mode === 'paper' ? 'Generate papers first' : 'Not attempted'}</Table.Td>
                  <Table.Td>{mode === 'paper' && row.liveRank ? qualified ? <Badge color="green">Top {targetQualified}</Badge> : <Badge color="gray">Not qualified</Badge> : row.qualified ? <Badge color="green">Qualified</Badge> : 'Pending'}</Table.Td>
                </Table.Tr>;
              })}</Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          {mode === 'paper' && sets.length > 0 ? <Group justify="space-between" mt="md">
            <Text size="sm" c="dimmed">{rankedRows.filter((row) => row.liveMarks !== null).length} / {students.length} marks entered · top {targetQualified} qualify</Text>
            <Button color="violet" loading={qualifying} disabled={!targetQualified || students.length === 0 || students.some((id) => !marks[id]?.trim() && !roster.find((row) => row.studentId === id)?.hasMarks)} onClick={() => void rankAndQualify()}>Save marks & confirm top {targetQualified}</Button>
          </Group> : null}
        </Card>
      )}
      <style>{`@media print{body *{visibility:hidden!important}.selection-print-area,.selection-print-area *{visibility:visible!important}.selection-print-area{position:absolute;inset:0;width:100%}.selection-print-set{page-break-after:always;padding:12mm;color:#000}.selection-print-set:last-child{page-break-after:auto}}`}</style>
    </Stack>
  );
}
