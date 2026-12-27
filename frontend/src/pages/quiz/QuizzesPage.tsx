import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Group, Modal, MultiSelect, Select, SimpleGrid, Skeleton, Stack, Text, TextInput, Textarea, Title } from '@mantine/core';
import { IconArchive, IconPlus, IconTrophy, IconTrash } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';
import api from '../../lib/api';
import { useAuth } from '../../lib/useAuth';
import type { PaginatedResponse, Quiz, QuizProgrammeType } from '../../types';

type TeacherSlot = {
  classId: string; className: string; section: string; academicYearId: string;
  sessionType: string; subjectId: string; subjectName: string; periodId: string;
  periodNumber: number; dayOfWeek: string; startTime: string; endTime: string;
};

function slotDuration(slot: TeacherSlot) {
  const toMinutes = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  };
  return Math.max(0, toMinutes(slot.endTime) - toMinutes(slot.startTime));
}

const programmeLabels: Record<QuizProgrammeType, string> = {
  subject_classroom: 'Subject-wise classroom quiz',
  class_house: 'Class / House quiz',
  competition_event: 'Competition event quiz',
};
type CurriculumOption = { title: string; order?: number; lessons: Array<{ title: string; topics: string[] }> };

const statusColors: Record<string, string> = { draft: 'gray', scheduled: 'indigo', live: 'green', paused: 'yellow', completed: 'teal', cancelled: 'red' };
const staffRoles = ['admin','academic_coordinator','academic_head','principal','exam_coordinator','teacher','eca_coordinator','quiz_club_coach','dance_coach','sports_coach','house_coordinator','quiz_coordinator','quiz_organizer'];

function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) return 'Something went wrong.';
  const message = error.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : typeof message === 'string' ? message : error.message;
}

export function QuizzesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get('eventId') || undefined;
  const isStaff = staffRoles.includes(user?.role || '');
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [archived, setArchived] = useState(false);
  const [createOpened, setCreateOpened] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [programmeType, setProgrammeType] = useState<QuizProgrammeType>(user?.role === 'teacher' ? 'subject_classroom' : 'competition_event');
  const [teacherSlots, setTeacherSlots] = useState<TeacherSlot[]>([]);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | null>(null);
  const [draftQuizId, setDraftQuizId] = useState<string | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumOption[]>([]);
  const [curriculumLoading, setCurriculumLoading] = useState(false);
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [selectedLessons, setSelectedLessons] = useState<string[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [curriculumStep, setCurriculumStep] = useState(false);
  const selectedSlot = teacherSlots.find((slot) => slot.dayOfWeek === selectedDay && slot.periodId === selectedPeriodId) || null;

  useEffect(() => {
    if (user?.role !== 'teacher') return;
    api.get<{ currentAcademicYearId?: string; schedules: Array<{
      classId: { _id: string; className: string; section: string } | string;
      academicYearId: { _id: string } | string; sessionType: string;
      entries: Array<{ dayOfWeek: string; periodId: { _id: string; periodNumber: number; startTime: string; endTime: string } | string; subjectId: { _id: string; name: string } | string }>;
    }> }>('/academic-management/my-timetable').then(({ data }) => {
      const slots = data.schedules.filter((schedule) => {
        const year = schedule.academicYearId;
        return !data.currentAcademicYearId || (typeof year !== 'string' && year._id === data.currentAcademicYearId);
      }).flatMap((schedule) => {
        const cls = schedule.classId, year = schedule.academicYearId;
        if (typeof cls === 'string' || typeof year === 'string') return [];
        return schedule.entries.flatMap((entry) => {
          const period = entry.periodId, subject = entry.subjectId;
          if (typeof period === 'string' || typeof subject === 'string') return [];
          return [{
            classId: cls._id, className: cls.className, section: cls.section, academicYearId: year._id,
            sessionType: schedule.sessionType, subjectId: subject._id, subjectName: subject.name,
            periodId: period._id, periodNumber: period.periodNumber, dayOfWeek: entry.dayOfWeek,
            startTime: period.startTime, endTime: period.endTime,
          }];
        });
      });
      setTeacherSlots(slots);
      if (slots[0]) { setSelectedDay(slots[0].dayOfWeek); setSelectedPeriodId(slots[0].periodId); }
    }).catch((error) => notifications.show({ title: 'Could not load timetable', message: errorMessage(error), color: 'red' }));
  }, [user?.role]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<PaginatedResponse<Quiz>>('/quiz/quizzes', { params: { page: 1, limit: 50, archived, eventId } });
      setQuizzes(data.data);
    } catch (error) {
      notifications.show({ title: 'Could not load quizzes', message: errorMessage(error), color: 'red' });
    } finally { setLoading(false); }
  }, [archived, eventId]);

  useEffect(() => { void load(); }, [load]);

  const createQuiz = async () => {
    if (programmeType === 'subject_classroom' && !selectedSlot) {
      notifications.show({ title: 'Timetable period required', message: 'Choose a day and period from your published timetable.', color: 'yellow' });
      return;
    }
    if (!title.trim()) {
      notifications.show({ title: 'Quiz title required', message: 'Enter a name for this quiz.', color: 'yellow' });
      return;
    }
    setSaving(true);
    try {
      if (!draftQuizId) {
        const { data } = await api.post<Quiz>('/quiz/quizzes', {
          title: title.trim(),
          description: description.trim() || undefined,
          programmeType,
          eventId,
          ...(selectedSlot ? {
            timetableSlot: selectedSlot,
            classId: selectedSlot.classId,
            className: selectedSlot.className,
            section: selectedSlot.section,
            academicYearId: selectedSlot.academicYearId,
            subjectId: selectedSlot.subjectId,
            subject: selectedSlot.subjectName,
            durationMinutes: slotDuration(selectedSlot),
          } : {}),
        });
        if (programmeType === 'subject_classroom') {
          setDraftQuizId(data._id);
          setCurriculumLoading(true);
          try {
            const { data: options } = await api.get<{ units: CurriculumOption[] }>('/quiz/quizzes/' + data._id + '/curriculum-options');
            setCurriculum(options.units || []);
          } catch (error) {
            notifications.show({ title: 'Curriculum options unavailable', message: errorMessage(error), color: 'yellow' });
            setCurriculum([]);
          } finally {
            setCurriculumLoading(false);
          }
          setCurriculumStep(true);
          notifications.show({ title: 'Academic scope ready', message: 'Select the unit or chapter and lesson before opening the quiz workspace.', color: 'blue' });
          return;
        }
        notifications.show({ title: 'Quiz created', message: 'Your quiz workspace is ready.', color: 'green' });
        setCreateOpened(false);
        navigate('/quiz-workspace/' + data._id + '/dashboard');
        return;
      }

      if (!selectedUnits.length || !selectedLessons.length) {
        notifications.show({ title: 'Curriculum scope required', message: 'Select at least one unit/chapter and one lesson. Topics are optional.', color: 'yellow' });
        return;
      }
      const details = curriculum
        .filter((unit) => selectedUnits.includes(unit.title))
        .flatMap((unit) => unit.lessons
          .filter((lesson) => selectedLessons.includes(unit.title + '::' + lesson.title))
          .map((lesson) => ({
            unitTitle: unit.title,
            unitOrder: unit.order,
            lessonTitle: lesson.title,
            topics: lesson.topics.filter((topic) => selectedTopics.includes(unit.title + '::' + lesson.title + '::' + topic)),
          })));
      await api.patch('/quiz/quizzes/' + draftQuizId, {
        curriculumUnits: selectedUnits,
        curriculumLessons: details.map((item) => item.lessonTitle),
        topics: details.flatMap((item) => item.topics),
        curriculumDetails: details,
      });
      notifications.show({ title: 'Quiz created', message: 'Timetable and curriculum scope saved. All question selection will use this scope.', color: 'green' });
      setCreateOpened(false);
      navigate('/quiz-workspace/' + draftQuizId + '/dashboard');
    } catch (error) {
      notifications.show({ title: draftQuizId ? 'Could not save curriculum scope' : 'Could not create quiz', message: errorMessage(error), color: 'red' });
    } finally { setSaving(false); }
  };

  const deleteQuiz = async (quiz: Quiz) => {
    const confirmed = window.confirm(`Permanently delete “${quiz.title}”? This is allowed only when no student attempts need to be retained. This action cannot be undone.`);
    if (!confirmed) return;
    try {
      await api.delete(`/quiz/quizzes/${quiz._id}`);
      notifications.show({ title: 'Quiz deleted', message: 'The quiz and its draft round setup were removed.', color: 'green' });
      await load();
    } catch (error) {
      notifications.show({ title: 'Could not delete quiz', message: errorMessage(error), color: 'red' });
    }
  };

  const archiveQuiz = async (quiz: Quiz) => {
    try {
      await api.patch(`/quiz/quizzes/${quiz._id}/${archived ? 'restore' : 'archive'}`);
      notifications.show({ title: archived ? 'Quiz restored' : 'Quiz archived', message: 'Quiz data and scoring history are preserved.', color: 'green' });
      await load();
    } catch (error) {
      notifications.show({ title: 'Could not update quiz', message: errorMessage(error), color: 'red' });
    }
  };

  return (
    <Stack gap="xl">
      <Group justify="space-between" align="flex-end">
        <div>
          <Text size="xs" fw={700} c="dimmed" tt="uppercase" lts={1}>QUIZ MANAGEMENT</Text>
          <Title order={2} mt={4}>Quiz events</Title>
          <Text c="dimmed" mt={6}>Create a quiz, then manage every part of it inside its own workspace.</Text>
        </div>
        <Group>
          <Button variant={archived ? 'light' : 'default'} color="gray" onClick={() => setArchived((value) => !value)}>{archived ? 'View active quizzes' : 'View archive'}</Button>
          {isStaff && !archived && <Button leftSection={<IconPlus size={16}/>} onClick={() => { setTitle(''); setDescription(''); setDraftQuizId(null); setCurriculum([]); setSelectedUnits([]); setSelectedLessons([]); setSelectedTopics([]); setCurriculumStep(false); setCreateOpened(true); }}>Create quiz</Button>}
        </Group>
      </Group>

      {loading ? <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }}><Skeleton height={190}/><Skeleton height={190}/><Skeleton height={190}/></SimpleGrid>
      : quizzes.length === 0 ? <Card withBorder radius="lg" p="xl"><Stack align="center" gap="sm"><IconTrophy size={34}/><Title order={4}>No {archived ? 'archived' : 'quizzes'} yet</Title><Text c="dimmed" ta="center">Create a quiz to open its dedicated management workspace.</Text>{isStaff && !archived && <Button onClick={() => { setTitle(''); setDescription(''); setDraftQuizId(null); setCurriculum([]); setSelectedUnits([]); setSelectedLessons([]); setSelectedTopics([]); setCurriculumStep(false); setCreateOpened(true); }}>Create your first quiz</Button>}</Stack></Card>
      : <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="md">
          {quizzes.map((quiz) => (
            <Card key={quiz._id} withBorder radius="lg" padding="lg">
              <Stack gap="md">
                <Group justify="space-between" align="flex-start">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Title order={4} lineClamp={2}>{quiz.title}</Title>
                    <Text size="xs" c="dimmed" mt={5}>{quiz.subject || 'General quiz'} · {quiz.questions?.length ?? 0} questions</Text>
                  </div>
                  <Badge color={statusColors[quiz.status] || 'gray'} variant="light" tt="capitalize">{quiz.status}</Badge>
                </Group>
                <Group gap="xs">
                  <Badge variant="light">{programmeLabels[quiz.programmeType] || 'Quiz'}</Badge>
                  <Badge variant="outline" color="gray">{quiz.participationMode || 'Not configured'}</Badge>
                  {quiz.isArchived && <Badge color="gray">Archived</Badge>}
                </Group>
                <Group justify="space-between" mt="auto">
                  <Text size="xs" c="dimmed">{quiz.attemptCount ?? 0} participants · {quiz.totalMarks ?? 0} marks</Text>
                  <Group gap="xs">
                    <Button size="sm" variant="subtle" color="gray" leftSection={<IconArchive size={15}/>} onClick={() => void archiveQuiz(quiz)}>{archived ? 'Restore' : 'Archive'}</Button>
                    <Button size="sm" variant="subtle" color="red" leftSection={<IconTrash size={15}/>} onClick={() => void deleteQuiz(quiz)}>Delete</Button>
                    <Button size="sm" onClick={() => navigate(`/quiz-workspace/${quiz._id}/dashboard`)}>Open workspace</Button>
                  </Group>
                </Group>
              </Stack>
            </Card>
          ))}
        </SimpleGrid>}

      <Modal opened={createOpened} onClose={() => !saving && setCreateOpened(false)} title={curriculumStep ? 'Set academic curriculum scope' : 'Create a quiz'} centered size="lg">
        <Stack gap="md">
          {!curriculumStep ? <>
            <Alert color="blue" title="Define the quiz scope first">Choose the timetable assignment. Next, select the unit/chapter and lesson that students have studied. These settings guide question selection throughout the quiz.</Alert>
            <TextInput label="Quiz title" required maxLength={140} placeholder="e.g. Class 7 Science — Unit 2 Quiz" value={title} onChange={(event) => setTitle(event.currentTarget.value)}/>
            <Textarea label="Description" maxLength={1000} autosize minRows={3} value={description} onChange={(event) => setDescription(event.currentTarget.value)}/>
            <Select label="Quiz category" required value={programmeType} onChange={(value) => value && setProgrammeType(value as QuizProgrammeType)} data={Object.entries(programmeLabels).filter(([value]) => user?.role === 'teacher' ? value === 'subject_classroom' : true).map(([value,label]) => ({ value, label }))}/>
            {programmeType === 'subject_classroom' && <>
              <Alert color="blue" title="Timetable assignment">Day and period are selected from your published timetable. Class, section, subject and duration are filled automatically.</Alert>
              <Select label="Day" required placeholder="Choose day" value={selectedDay} onChange={(value) => { setSelectedDay(value); const first = teacherSlots.find((slot) => slot.dayOfWeek === value); setSelectedPeriodId(first?.periodId || null); }} data={[...new Set(teacherSlots.map((slot) => slot.dayOfWeek))].map((day) => ({ value: day, label: day.charAt(0).toUpperCase() + day.slice(1) }))}/>
              <Select label="Period" required placeholder="Choose period" value={selectedPeriodId} onChange={setSelectedPeriodId} data={teacherSlots.filter((slot) => slot.dayOfWeek === selectedDay).map((slot) => ({ value: slot.periodId, label: 'Period ' + slot.periodNumber + ' · ' + slot.startTime + '–' + slot.endTime }))}/>
              {selectedSlot && <Card withBorder radius="md" p="sm"><Stack gap={4}>
                <Text size="sm"><b>Class and section:</b> {selectedSlot.className} · {selectedSlot.section}</Text>
                <Text size="sm"><b>Subject:</b> {selectedSlot.subjectName}</Text>
                <Text size="sm"><b>Period time:</b> {selectedSlot.startTime}–{selectedSlot.endTime}</Text>
                <Text size="sm"><b>Duration:</b> {slotDuration(selectedSlot)} minutes (from timetable)</Text>
              </Stack></Card>}
              {teacherSlots.length === 0 && <Alert color="yellow">No published timetable periods were found for the current academic year.</Alert>}
            </>}
          </> : <>
            <Alert color="blue" title="Choose what students have studied">Select one or more units/chapters and at least one lesson. Topics are optional: leaving them empty means questions can cover the whole selected lesson or chapter.</Alert>
            {curriculumLoading ? <Skeleton height={90}/> : <>
              <MultiSelect searchable clearable label="Unit / chapter" placeholder="Select units or chapters" data={curriculum.map((unit) => ({ value: unit.title, label: unit.title }))} value={selectedUnits} onChange={(values) => {
                setSelectedUnits(values);
                const available = new Set(curriculum.filter((unit) => values.includes(unit.title)).flatMap((unit) => unit.lessons.map((lesson) => unit.title + '::' + lesson.title)));
                setSelectedLessons((current) => current.filter((value) => available.has(value)));
                setSelectedTopics((current) => current.filter((value) => available.has(value.split('::').slice(0, 2).join('::'))));
              }}/>
              <MultiSelect searchable clearable label="Lesson" placeholder="Select lessons from selected units" data={curriculum.filter((unit) => selectedUnits.includes(unit.title)).flatMap((unit) => unit.lessons.map((lesson) => ({ value: unit.title + '::' + lesson.title, label: unit.title + ' — ' + lesson.title })))} value={selectedLessons} onChange={(values) => {
                setSelectedLessons(values);
                const allowed = new Set(values);
                setSelectedTopics((current) => current.filter((value) => allowed.has(value.split('::').slice(0, 2).join('::'))));
              }} disabled={!selectedUnits.length}/>
              <MultiSelect searchable clearable label="Topics (optional)" placeholder="Leave empty to cover the whole selected lesson" data={curriculum.filter((unit) => selectedUnits.includes(unit.title)).flatMap((unit) => unit.lessons.filter((lesson) => selectedLessons.includes(unit.title + '::' + lesson.title)).flatMap((lesson) => lesson.topics.map((topic) => ({ value: unit.title + '::' + lesson.title + '::' + topic, label: unit.title + ' — ' + lesson.title + ' — ' + topic }))))} value={selectedTopics} onChange={setSelectedTopics} disabled={!selectedLessons.length}/>
              {curriculum.length === 0 && <Alert color="yellow" title="No curriculum choices found">There are no approved questions with unit and lesson metadata for this timetable subject yet. Add curriculum-tagged approved questions to the matching question bank, then retry.</Alert>}
            </>}
          </>}
          <Group justify="space-between">
            {curriculumStep ? <Button variant="default" onClick={() => setCreateOpened(false)} disabled={saving}>Keep draft & close</Button> : <Button variant="default" onClick={() => setCreateOpened(false)} disabled={saving}>Cancel</Button>}
            <Button loading={saving || curriculumLoading} disabled={curriculumStep && (curriculumLoading || curriculum.length === 0)} onClick={() => void createQuiz()}>{curriculumStep ? 'Save scope & open workspace' : programmeType === 'subject_classroom' ? 'Continue to curriculum' : 'Create & open workspace'}</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
