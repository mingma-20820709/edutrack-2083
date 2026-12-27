import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Group, MultiSelect, NumberInput, Select, SimpleGrid, Skeleton, Stack, Text, TextInput, Textarea, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useParams } from 'react-router-dom';
import api from '../../lib/api';
import { markQuizWorkspaceSaved } from '../../lib/quizWorkspace';
import { formatNepaliDate, toLocalDateInputValue } from '../../lib/calendarDates';

type Settings = {
  title: string;
  description?: string;
  participationMode: 'individual' | 'team' | 'house' | 'group';
  questionSource: 'academic_bank' | 'shared_academic' | 'independent_gk';
  purpose: 'subject' | 'gk_growth';
  noOfRounds: number;
  participantCount: number;
  groupCount: number;
  membersPerGroup: number;
  extraQuestionsPerRound: number;
  selectionDate?: string;
  finalCompetitionDate?: string;
  curriculumUnits: string[];
  curriculumLessons: string[];
  curriculumChapters: string[];
  topics: string[];
  curriculumDetails: Array<{ unitTitle: string; unitOrder?: number; chapterTitle?: string; lessonTitle: string; topics: string[] }>;
  subject: string;
  className: string;
  section: string;
  durationMinutes: number;
  timetableSlot?: { dayOfWeek: string; periodNumber: number; startTime: string; endTime: string; subjectName: string };
};

const defaults: Settings = {
  title: '', description: '', participationMode: 'individual',
  questionSource: 'academic_bank', purpose: 'subject', noOfRounds: 1,
  participantCount: 0, groupCount: 0, membersPerGroup: 0,
  extraQuestionsPerRound: 2, selectionDate: '', finalCompetitionDate: '', curriculumUnits: [], curriculumLessons: [], curriculumChapters: [], topics: [], curriculumDetails: [],
  subject: '', className: '', section: '', durationMinutes: 0, timetableSlot: undefined,
};

function dateValue(value?: string) {
  return value ? toLocalDateInputValue(value) : '';
}

function periodDuration(slot?: Settings['timetableSlot']) {
  if (!slot?.startTime || !slot.endTime) return 0;
  const minutes = (time: string) => { const [hours, mins] = time.split(':').map(Number); return hours * 60 + mins; };
  return Math.max(0, minutes(slot.endTime) - minutes(slot.startTime));
}

type CurriculumLesson = { title: string; topics: string[] };
type CurriculumOption = { title: string; order?: number; lessons: CurriculumLesson[]; chapters?: Array<{ title: string; lessons: CurriculumLesson[] }> };

export function QuizSettingsPage() {
  const { quizId = '' } = useParams();
  const [form, setForm] = useState<Settings>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasSelection, setHasSelection] = useState(false);
  const [curriculum, setCurriculum] = useState<CurriculumOption[]>([]);
  const [curriculumLoading, setCurriculumLoading] = useState(false);
  const [curriculumStructure, setCurriculumStructure] = useState({ hasUnits: true, hasChapters: false, hasLessons: true, hasTopics: true });

  useEffect(() => {
    let active = true;
    api.get<Record<string, unknown>>(`/quiz/quizzes/${quizId}`)
      .then(({ data }) => {
        if (!active) return;
        setForm({
          title: String(data.title || ''),
          description: String(data.description || ''),
          participationMode: (data.participationMode as Settings['participationMode']) || 'individual',
          questionSource: (data.questionSource as Settings['questionSource']) || 'academic_bank',
          purpose: (data.purpose as Settings['purpose']) || 'subject',
          noOfRounds: Number(data.noOfRounds ?? 1),
          participantCount: Number(data.participantCount ?? 0),
          groupCount: Number(data.groupCount ?? 0),
          membersPerGroup: Number(data.membersPerGroup ?? 0),
          extraQuestionsPerRound: Number(data.extraQuestionsPerRound ?? 2),
          selectionDate: dateValue(data.selectionDate as string | undefined),
          finalCompetitionDate: dateValue(data.finalCompetitionDate as string | undefined),
          curriculumUnits: Array.isArray(data.curriculumUnits) ? data.curriculumUnits as string[] : [],
          curriculumLessons: Array.isArray(data.curriculumLessons) ? data.curriculumLessons as string[] : [],
          curriculumChapters: Array.isArray(data.curriculumChapters) ? data.curriculumChapters as string[] : [],
          topics: Array.isArray(data.topics) ? data.topics as string[] : [],
          curriculumDetails: Array.isArray(data.curriculumDetails) ? data.curriculumDetails as Settings['curriculumDetails'] : [],
          subject: String(data.subject || (data.timetableSlot as Settings['timetableSlot'] | undefined)?.subjectName || ''),
          className: String(data.className || ''),
          section: String(data.section || ''),
          durationMinutes: Number(data.durationMinutes || periodDuration(data.timetableSlot as Settings['timetableSlot'] | undefined)),
          timetableSlot: data.timetableSlot && typeof data.timetableSlot === 'object' ? data.timetableSlot as Settings['timetableSlot'] : undefined,
        });
        setHasSelection(Boolean(data.selectionDate || data.finalCompetitionDate));
        setCurriculumLoading(true);
        api.get<{ units: CurriculumOption[]; structure?: typeof curriculumStructure }>(`/quiz/quizzes/${quizId}/curriculum-options`).then(({ data: options }) => { setCurriculum(options.units || []); if (options.structure) setCurriculumStructure(options.structure); }).catch(() => setCurriculum([])).finally(() => setCurriculumLoading(false));
      })
      .catch(() => notifications.show({ title: 'Could not load settings', message: 'Check your access and try again.', color: 'red' }))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [quizId]);

  const change = <K extends keyof Settings>(key: K, value: Settings[K]) => setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    if (!form.title.trim()) {
      notifications.show({ title: 'Quiz title required', message: 'Enter a title before saving.', color: 'yellow' });
      return;
    }
    setSaving(true);
    try {
      const editableForm = Object.fromEntries(
        Object.entries(form).filter(([key]) => !['subject', 'className', 'section', 'durationMinutes', 'timetableSlot'].includes(key)),
      );
      const payload = {
        ...editableForm,
        title: form.title.trim(),
        description: form.description?.trim() || '',
        selectionDate: hasSelection && form.selectionDate ? new Date(form.selectionDate).toISOString() : null,
        finalCompetitionDate: hasSelection && form.finalCompetitionDate ? new Date(form.finalCompetitionDate).toISOString() : null,
        curriculumUnits: form.curriculumUnits,
        curriculumLessons: form.curriculumLessons,
        curriculumChapters: form.curriculumChapters,
        topics: form.topics,
        curriculumDetails: form.curriculumDetails,
      };
      await api.patch(`/quiz/quizzes/${quizId}`, payload);
      markQuizWorkspaceSaved(quizId);
      notifications.show({ title: 'Settings saved', message: 'Your quiz configuration has been updated.', color: 'green' });
    } catch (error) {
      const response = (error as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
      notifications.show({ title: 'Could not save settings', message: Array.isArray(response) ? response.join(', ') : response || 'Please review the fields and try again.', color: 'red' });
    } finally { setSaving(false); }
  };

  if (loading) return <Stack><Skeleton height={38}/><Skeleton height={180}/><Skeleton height={180}/></Stack>;

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <div><Title order={2}>Quiz settings</Title><Text c="dimmed" mt={4}>Configure the programme structure here. Round mechanics, passing and rotation belong in Round Setup.</Text></div>
        <Badge color="blue" variant="light">Draft configuration</Badge>
      </Group>
      <Card withBorder radius="lg" p="lg">
        <Stack gap="md">
          <Title order={4}>Basic information</Title>
          <TextInput label="Quiz title" required value={form.title} onChange={(event) => change('title', event.currentTarget.value)} maxLength={140}/>
          <Textarea label="Description" value={form.description || ''} onChange={(event) => change('description', event.currentTarget.value)} minRows={3} maxLength={1000}/>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <Select label="Purpose" value={form.purpose} onChange={(value) => value && change('purpose', value as Settings['purpose'])} data={[{ value: 'subject', label: 'Subject / academic quiz' }, { value: 'gk_growth', label: 'GK growth quiz' }]}/>
            <Select label="Question bank" value={form.questionSource} onChange={(value) => value && change('questionSource', value as Settings['questionSource'])} data={[{ value: 'academic_bank', label: 'School academic question bank' }, { value: 'shared_academic', label: 'Shared academic question bank' }, { value: 'independent_gk', label: 'Independent GK question bank' }]}/>
          </SimpleGrid>
        </Stack>
      </Card>
      <Card withBorder radius="lg" p="lg">
        <Stack gap="md">
          <Title order={4}>Timetable and academic scope</Title>
          <Text size="sm" c="dimmed">This is the master scope inherited by question selection, selection assessment, every round and student eligibility.</Text>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <Text size="sm"><b>Day:</b> {form.timetableSlot?.dayOfWeek ? form.timetableSlot.dayOfWeek.charAt(0).toUpperCase() + form.timetableSlot.dayOfWeek.slice(1) : 'Not assigned'}</Text>
            <Text size="sm"><b>Period:</b> {form.timetableSlot?.periodNumber ? 'Period ' + form.timetableSlot.periodNumber : 'Not assigned'}</Text>
            <Text size="sm"><b>Class / section:</b> {form.className || '—'} {form.section || ''}</Text>
            <Text size="sm"><b>Subject:</b> {form.subject || form.timetableSlot?.subjectName || 'Not assigned'}</Text>
            <Text size="sm"><b>Period time:</b> {form.timetableSlot ? form.timetableSlot.startTime + '–' + form.timetableSlot.endTime : '—'}</Text>
            <Text size="sm"><b>Period duration:</b> {form.durationMinutes ? form.durationMinutes + ' minutes (from timetable)' : 'Not assigned'}</Text>
          </SimpleGrid>
        </Stack>
      </Card>
      <Card withBorder radius="lg" p="lg">
        <Stack gap="md">
          <Title order={4}>Curriculum scope</Title>
          <Text size="sm" c="dimmed">Select units or chapters, then choose lessons and their topics. Choose the unit/chapter and lesson that students have studied. The selected curriculum scope is applied to selection-question generation and all quiz rounds; selecting individual topics is optional.</Text>
          <Text size="xs" c="dimmed">The selectors below adapt to the curriculum mapping in this subject’s question bank. Select more than one item at each level; lower levels are filtered by your selections above.</Text>
          {curriculumStructure.hasUnits && <MultiSelect searchable clearable label="Units" placeholder={curriculumLoading ? 'Loading book structure…' : 'Select one or more units'} data={curriculum.filter(unit => unit.title !== 'General').map(unit => ({ value: unit.title, label: unit.title }))} value={form.curriculumUnits} onChange={(values) => {
            const validDetails = form.curriculumDetails.filter(item => values.includes(item.unitTitle));
            const validChapters = curriculum.filter(unit => values.includes(unit.title)).flatMap(unit => (unit.chapters || []).filter(chapter => form.curriculumChapters.includes(chapter.title)).map(chapter => chapter.title));
            setForm(current => ({ ...current, curriculumUnits: values, curriculumChapters: validChapters, curriculumLessons: validDetails.map(item => item.lessonTitle), topics: validDetails.flatMap(item => item.topics), curriculumDetails: validDetails }));
          }} disabled={curriculumLoading || curriculum.length === 0}/>}
          {curriculumStructure.hasChapters && <MultiSelect searchable clearable label="Chapters" placeholder="Select one or more chapters" data={curriculum.filter(unit => !curriculumStructure.hasUnits || form.curriculumUnits.includes(unit.title)).flatMap(unit => (unit.chapters || []).map(chapter => ({ value: unit.title + '::' + chapter.title, label: (curriculumStructure.hasUnits ? unit.title + ' — ' : '') + chapter.title })))} value={curriculum.filter(unit => !curriculumStructure.hasUnits || form.curriculumUnits.includes(unit.title)).flatMap(unit => (unit.chapters || []).filter(chapter => form.curriculumChapters.includes(chapter.title)).map(chapter => unit.title + '::' + chapter.title))} onChange={(values) => {
            const selected = new Set(values);
            const details = curriculum.filter(unit => !curriculumStructure.hasUnits || form.curriculumUnits.includes(unit.title)).flatMap(unit => (unit.chapters || []).filter(chapter => selected.has(unit.title + '::' + chapter.title)).flatMap(chapter => chapter.lessons.map(lesson => ({ unitTitle: unit.title, chapterTitle: chapter.title, lessonTitle: lesson.title, topics: lesson.topics.filter(topic => form.topics.includes(topic)) }))));
            setForm(current => ({ ...current, curriculumChapters: [...new Set(values.map(value => value.split('::').slice(1).join('::')))], curriculumLessons: details.map(item => item.lessonTitle), topics: details.flatMap(item => item.topics), curriculumDetails: details }));
          }} disabled={curriculumLoading || (curriculumStructure.hasUnits && form.curriculumUnits.length === 0)}/>}
          {curriculumStructure.hasLessons && <MultiSelect searchable clearable label="Lessons" placeholder="Select one or more lessons" data={curriculum.filter(unit => !curriculumStructure.hasUnits || form.curriculumUnits.includes(unit.title)).flatMap(unit => {
            const chapterLessons = (unit.chapters || []).filter(chapter => !curriculumStructure.hasChapters || form.curriculumChapters.includes(chapter.title)).flatMap(chapter => chapter.lessons.map(lesson => ({ value: unit.title + '::' + chapter.title + '::' + lesson.title, label: unit.title + ' — ' + chapter.title + ' — ' + lesson.title })));
            const directLessons = (unit.lessons || []).map(lesson => ({ value: unit.title + '::::' + lesson.title, label: (unit.title !== 'General' ? unit.title + ' — ' : '') + lesson.title }));
            return [...chapterLessons, ...directLessons];
          })} value={form.curriculumDetails.map(item => item.unitTitle + '::' + (item.chapterTitle || '') + '::' + item.lessonTitle)} onChange={(values) => {
            const selected = new Set(values);
            const details = curriculum.filter(unit => !curriculumStructure.hasUnits || form.curriculumUnits.includes(unit.title)).flatMap(unit => {
              const chapterDetails = (unit.chapters || []).flatMap(chapter => chapter.lessons.filter(lesson => selected.has(unit.title + '::' + chapter.title + '::' + lesson.title)).map(lesson => ({ unitTitle: unit.title, chapterTitle: chapter.title, lessonTitle: lesson.title, topics: lesson.topics.filter(topic => form.topics.includes(topic)) })));
              const directDetails = (unit.lessons || []).filter(lesson => selected.has(unit.title + '::::' + lesson.title)).map(lesson => ({ unitTitle: unit.title, lessonTitle: lesson.title, topics: lesson.topics.filter(topic => form.topics.includes(topic)) }));
              return [...chapterDetails, ...directDetails];
            });
            setForm(current => ({ ...current, curriculumLessons: details.map(item => item.lessonTitle), topics: details.flatMap(item => item.topics), curriculumDetails: details }));
          }} disabled={curriculumLoading || (curriculumStructure.hasUnits && form.curriculumUnits.length === 0) || (curriculumStructure.hasChapters && form.curriculumChapters.length === 0)}/>
          }
          {curriculumStructure.hasTopics && <MultiSelect searchable clearable label="Topics" placeholder="Select one or more topics" data={form.curriculumDetails.flatMap(item => {
            const unit = curriculum.find(entry => entry.title === item.unitTitle);
            const lesson = item.chapterTitle ? unit?.chapters?.find(chapter => chapter.title === item.chapterTitle)?.lessons.find(entry => entry.title === item.lessonTitle) : unit?.lessons.find(entry => entry.title === item.lessonTitle);
            return (lesson?.topics || []).map(topic => ({ value: item.unitTitle + '::' + (item.chapterTitle || '') + '::' + item.lessonTitle + '::' + topic, label: [item.unitTitle, item.chapterTitle, item.lessonTitle, topic].filter(Boolean).join(' — ') }));
          })} value={form.curriculumDetails.flatMap(item => item.topics.map(topic => item.unitTitle + '::' + (item.chapterTitle || '') + '::' + item.lessonTitle + '::' + topic))} onChange={(values) => {
            const selected = new Set(values);
            const details = form.curriculumDetails.map(item => {
              const unit = curriculum.find(entry => entry.title === item.unitTitle);
              const lesson = item.chapterTitle ? unit?.chapters?.find(chapter => chapter.title === item.chapterTitle)?.lessons.find(entry => entry.title === item.lessonTitle) : unit?.lessons.find(entry => entry.title === item.lessonTitle);
              return { ...item, topics: (lesson?.topics || []).filter(topic => selected.has(item.unitTitle + '::' + (item.chapterTitle || '') + '::' + item.lessonTitle + '::' + topic)) };
            });
            setForm(current => ({ ...current, topics: details.flatMap(item => item.topics), curriculumDetails: details }));
          }} disabled={form.curriculumDetails.length === 0}/>}
          {curriculum.length === 0 && !curriculumLoading && <Alert color="yellow" title="No curriculum options found">No approved questions with unit, lesson and topic metadata were found for this quiz’s current class, subject and question source.</Alert>}
        </Stack>
      </Card>
      <Card withBorder radius="lg" p="lg">
        <Stack gap="md">
          <Title order={4}>Competition structure</Title>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <Select label="Participation mode" value={form.participationMode} onChange={(value) => value && change('participationMode', value as Settings['participationMode'])} data={[{ value: 'individual', label: 'Individual students' }, { value: 'team', label: 'Teams' }, { value: 'house', label: 'Houses' }, { value: 'group', label: 'Groups' }]}/>
            <NumberInput label="Number of rounds" min={1} max={30} value={form.noOfRounds} onChange={(value) => change('noOfRounds', Number(value) || 1)}/>
            <NumberInput label="Expected participants" min={0} max={10000} value={form.participantCount} onChange={(value) => change('participantCount', Number(value) || 0)}/>
            <NumberInput label="Reserve questions per round" min={0} max={20} value={form.extraQuestionsPerRound} onChange={(value) => change('extraQuestionsPerRound', Number(value) || 0)}/>
            {['team', 'group', 'house'].includes(form.participationMode) && <>
              <NumberInput label="Number of groups / teams" min={0} max={1000} value={form.groupCount} onChange={(value) => change('groupCount', Number(value) || 0)}/>
              <NumberInput label="Members per group" min={0} max={100} value={form.membersPerGroup} onChange={(value) => change('membersPerGroup', Number(value) || 0)}/>
            </>}
          </SimpleGrid>
          <Alert color="blue" title="Round-level rules are configured separately">Negative marking, pass marks, passing time, audience fallback and participant rotation are intentionally not configured on this page.</Alert>
        </Stack>
      </Card>
      <Card withBorder radius="lg" p="lg">
        <Stack gap="md">
          <Title order={4}>Competition stages</Title>
          <Select label="Competition flow" value={hasSelection ? 'selection' : 'direct'} onChange={(value) => setHasSelection(value === 'selection')} data={[{ value: 'direct', label: 'Direct final round' }, { value: 'selection', label: 'Selection round followed by final' }]}/>
          {hasSelection && <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <Stack gap={4}><TextInput type="date" label="Selection date" value={form.selectionDate || ''} onChange={(event) => change('selectionDate', event.currentTarget.value)}/><Text size="xs" c="dimmed">नेपाली मिति: {form.selectionDate ? formatNepaliDate(new Date(form.selectionDate + 'T12:00:00')) : 'मिति चयन गर्नुहोस्'}</Text></Stack>
            <Stack gap={4}><TextInput type="date" label="Final competition date" value={form.finalCompetitionDate || ''} onChange={(event) => change('finalCompetitionDate', event.currentTarget.value)}/><Text size="xs" c="dimmed">नेपाली मिति: {form.finalCompetitionDate ? formatNepaliDate(new Date(form.finalCompetitionDate + 'T12:00:00')) : 'मिति चयन गर्नुहोस्'}</Text></Stack>
          </SimpleGrid>}
          <Text size="xs" c="dimmed">Selection workflow and qualified roster are managed in Selection Management. Choose dates here to define the stages.</Text>
        </Stack>
      </Card>
      <Group justify="flex-end"><Button loading={saving} onClick={() => void save()}>Save settings</Button></Group>
    </Stack>
  );
}
