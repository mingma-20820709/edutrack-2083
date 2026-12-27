import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Group, MultiSelect, NumberInput, Select, SimpleGrid, Skeleton, Stack, Text, TextInput, Textarea, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useParams } from 'react-router-dom';
import api from '../../lib/api';
import { markQuizWorkspaceSaved } from '../../lib/quizWorkspace';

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
  topics: string[];
  curriculumDetails: Array<{ unitTitle: string; unitOrder?: number; lessonTitle: string; topics: string[] }>;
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
  extraQuestionsPerRound: 2, selectionDate: '', finalCompetitionDate: '', curriculumUnits: [], curriculumLessons: [], topics: [], curriculumDetails: [],
  subject: '', className: '', section: '', durationMinutes: 0, timetableSlot: undefined,
};

function dateValue(value?: string) {
  return value ? new Date(value).toISOString().slice(0, 10) : '';
}

type CurriculumOption = { title: string; order?: number; lessons: Array<{ title: string; topics: string[] }> };

export function QuizSettingsPage() {
  const { quizId = '' } = useParams();
  const [form, setForm] = useState<Settings>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasSelection, setHasSelection] = useState(false);
  const [curriculum, setCurriculum] = useState<CurriculumOption[]>([]);
  const [curriculumLoading, setCurriculumLoading] = useState(false);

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
          topics: Array.isArray(data.topics) ? data.topics as string[] : [],
          curriculumDetails: Array.isArray(data.curriculumDetails) ? data.curriculumDetails as Settings['curriculumDetails'] : [],
          subject: String(data.subject || ''),
          className: String(data.className || ''),
          section: String(data.section || ''),
          durationMinutes: Number(data.durationMinutes || 0),
          timetableSlot: data.timetableSlot && typeof data.timetableSlot === 'object' ? data.timetableSlot as Settings['timetableSlot'] : undefined,
        });
        setHasSelection(Boolean(data.selectionDate || data.finalCompetitionDate));
        setCurriculumLoading(true);
        api.get<{ units: CurriculumOption[] }>(`/quiz/quizzes/${quizId}/curriculum-options`).then(({ data: options }) => setCurriculum(options.units || [])).catch(() => setCurriculum([])).finally(() => setCurriculumLoading(false));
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
            <Text size="sm"><b>Day:</b> {form.timetableSlot?.dayOfWeek || 'Not assigned'}</Text>
            <Text size="sm"><b>Period:</b> {form.timetableSlot?.periodNumber ? 'Period ' + form.timetableSlot.periodNumber : 'Not assigned'}</Text>
            <Text size="sm"><b>Class / section:</b> {form.className || '—'} {form.section || ''}</Text>
            <Text size="sm"><b>Subject:</b> {form.subject || 'Not assigned'}</Text>
            <Text size="sm"><b>Period time:</b> {form.timetableSlot ? form.timetableSlot.startTime + '–' + form.timetableSlot.endTime : '—'}</Text>
            <Text size="sm"><b>Period duration:</b> {form.durationMinutes ? form.durationMinutes + ' minutes (from timetable)' : 'Not assigned'}</Text>
          </SimpleGrid>
        </Stack>
      </Card>
      <Card withBorder radius="lg" p="lg">
        <Stack gap="md">
          <Title order={4}>Curriculum scope</Title>
          <Text size="sm" c="dimmed">Select units or chapters, then choose lessons and their topics. Choose the unit/chapter and lesson that students have studied. The selected curriculum scope is applied to selection-question generation and all quiz rounds; selecting individual topics is optional.</Text>
          <MultiSelect searchable clearable label="Units / chapters" placeholder={curriculumLoading ? 'Loading curriculum…' : 'Select units or chapters'} data={curriculum.map(unit => ({ value: unit.title, label: unit.title }))} value={form.curriculumUnits} onChange={(values) => {
            const selectedUnits = curriculum.filter(unit => values.includes(unit.title));
            const lessons = selectedUnits.flatMap(unit => unit.lessons.filter(lesson => form.curriculumLessons.includes(lesson.title)).map(lesson => `${unit.title}::${lesson.title}`));
            const details = selectedUnits.flatMap(unit => unit.lessons.filter(lesson => lessons.includes(`${unit.title}::${lesson.title}`)).map(lesson => ({ unitTitle: unit.title, lessonTitle: lesson.title, topics: lesson.topics.filter(topic => form.topics.includes(topic)) })));
            setForm(current => ({ ...current, curriculumUnits: values, curriculumLessons: lessons.map(value => value.split('::').slice(1).join('::')), topics: details.flatMap(item => item.topics), curriculumDetails: details }));
          }} disabled={curriculumLoading || curriculum.length === 0}/>
          <MultiSelect searchable clearable label="Lessons" placeholder="Select lessons from chosen units" data={curriculum.filter(unit => form.curriculumUnits.includes(unit.title)).flatMap(unit => unit.lessons.map(lesson => ({ value: `${unit.title}::${lesson.title}`, label: `${unit.title} — ${lesson.title}` })))} value={curriculum.filter(unit => form.curriculumUnits.includes(unit.title)).flatMap(unit => unit.lessons.filter(lesson => form.curriculumLessons.includes(lesson.title)).map(lesson => `${unit.title}::${lesson.title}`))} onChange={(values) => {
            const details = curriculum.filter(unit => form.curriculumUnits.includes(unit.title)).flatMap(unit => unit.lessons.filter(lesson => values.includes(`${unit.title}::${lesson.title}`)).map(lesson => ({ unitTitle: unit.title, lessonTitle: lesson.title, topics: lesson.topics.filter(topic => form.topics.includes(topic)) })));
            setForm(current => ({ ...current, curriculumLessons: values.map(value => value.split('::').slice(1).join('::')), topics: details.flatMap(item => item.topics), curriculumDetails: details }));
          }} disabled={form.curriculumUnits.length === 0}/>
          <MultiSelect searchable clearable label="Topics" placeholder="Select topics from chosen lessons" data={curriculum.filter(unit => form.curriculumUnits.includes(unit.title)).flatMap(unit => unit.lessons.filter(lesson => form.curriculumLessons.includes(lesson.title)).flatMap(lesson => lesson.topics.map(topic => ({ value: `${unit.title}::${lesson.title}::${topic}`, label: `${unit.title} — ${lesson.title} — ${topic}` }))))} value={form.curriculumDetails.flatMap(item => item.topics.map(topic => `${item.unitTitle}::${item.lessonTitle}::${topic}`))} onChange={(values) => {
            const selected = new Set(values);
            const details = curriculum.filter(unit => form.curriculumUnits.includes(unit.title)).flatMap(unit => unit.lessons.filter(lesson => form.curriculumLessons.includes(lesson.title)).map(lesson => ({ unitTitle: unit.title, lessonTitle: lesson.title, topics: lesson.topics.filter(topic => selected.has(`${unit.title}::${lesson.title}::${topic}`)) })));
            setForm(current => ({ ...current, topics: details.flatMap(item => item.topics), curriculumDetails: details }));
          }} disabled={form.curriculumLessons.length === 0}/>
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
            <TextInput type="date" label="Selection date" value={form.selectionDate || ''} onChange={(event) => change('selectionDate', event.currentTarget.value)}/>
            <TextInput type="date" label="Final competition date" value={form.finalCompetitionDate || ''} onChange={(event) => change('finalCompetitionDate', event.currentTarget.value)}/>
          </SimpleGrid>}
          <Text size="xs" c="dimmed">Selection workflow and qualified roster are managed in Selection Management. Choose dates here to define the stages.</Text>
        </Stack>
      </Card>
      <Group justify="flex-end"><Button loading={saving} onClick={() => void save()}>Save settings</Button></Group>
    </Stack>
  );
}
