import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Badge, Button, Card, Checkbox, Group, Select,
  SimpleGrid, Stack, Table, Tabs, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconClipboardCheck, IconRefresh } from '@tabler/icons-react';
import api from '../lib/api';
import type { PaginatedResponse, SchoolClass } from '../types';

interface StudentOption {
  _id: string;
  admissionNumber: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  rollNumber?: number;
}
interface SubjectOption { _id: string; name: string; code: string }
interface WorkItem {
  assignmentId: string;
  periodId?: { periodNumber: number; startTime: string; endTime: string } | string;
  dayOfWeek?: string;
  sessionType?: string;
  title: string;
  status: string;
  totalMarks: number;
  isLate: boolean;
  evaluation?: { totalMarks: number; marksAwarded: number; percentage: number };
}
interface DailyLearningRecord {
  date: string;
  student: StudentOption;
  class: { className: string; section: string };
  attendance: { status: string; remarks?: string } | null;
  classwork: WorkItem[];
  homework: WorkItem[];
  learningSkills: Array<{ skillKey: string; skillName: string; level: number; evidence?: string; nextStep?: string }>;
  handwriting: Array<{ overallLevel: number; criteria: Record<string, number>; remarks?: string; improvementGoal?: string }>;
  weaknesses: Array<{ tag: string; displayTag?: string; occurrenceCount: number; status: string }>;
  disciplineObservations: Array<{ category: string; observation: string; positive: boolean; followUpStatus: string }>;
  teacherRemarks?: string;
  summary: {
    assignments: number; submitted: number; evaluated: number; awaitingEvaluation: number;
    missingHomework: number; lateSubmissions: number; evaluatedMarks: number;
    marksAwarded: number; evaluatedAccuracy: number | null;
  };
}

const skillLevels = [
  { value: '1', label: '1 · Not demonstrated' },
  { value: '2', label: '2 · Needs significant support' },
  { value: '3', label: '3 · Developing' },
  { value: '4', label: '4 · Mostly independent' },
  { value: '5', label: '5 · Independent' },
];

export function DailyLearningRecordPage() {
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [classId, setClassId] = useState<string | null>(null);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [record, setRecord] = useState<DailyLearningRecord | null>(null);
  const [teacherRemarks, setTeacherRemarks] = useState('');
  const [skillKey, setSkillKey] = useState('');
  const [skillName, setSkillName] = useState('');
  const [skillLevel, setSkillLevel] = useState('3');
  const [skillEvidence, setSkillEvidence] = useState('');
  const [skillNextStep, setSkillNextStep] = useState('');
  const [handwritingLevel, setHandwritingLevel] = useState('3');
  const [handwritingCriteria, setHandwritingCriteria] = useState<Record<string, string>>({
    letterFormation: '3', spacing: '3', alignment: '3', sizeConsistency: '3', neatness: '3',
  });
  const [handwritingRemarks, setHandwritingRemarks] = useState('');
  const [improvementGoal, setImprovementGoal] = useState('');
  const [disciplineCategory, setDisciplineCategory] = useState('');
  const [disciplineObservation, setDisciplineObservation] = useState('');
  const [positiveObservation, setPositiveObservation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadRecord = useCallback(async () => {
    if (!classId || !studentId) { setRecord(null); return; }
    setLoading(true);
    try {
      const { data } = await api.get<DailyLearningRecord>(
        '/daily-records/classes/' + classId + '/students/' + studentId + '/learning',
        { params: { date } },
      );
      setRecord(data);
      setTeacherRemarks(data.teacherRemarks || '');
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      setRecord(null);
      notifications.show({ title: 'Daily record unavailable', message: response.response?.data?.message || 'Could not load this student record.', color: 'red' });
    } finally { setLoading(false); }
  }, [classId, studentId, date]);

  useEffect(() => {
    api.get<SchoolClass[]>('/daily-records/classes')
      .then(({ data }) => setClasses(data))
      .catch(() => notifications.show({ title: 'Classes unavailable', message: 'Could not load classes assigned for daily records.', color: 'red' }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!classId) { setStudents([]); setSubjects([]); setStudentId(null); setSubjectId(null); return; }
    setStudentId(null);
    setSubjectId(null);
    Promise.all([
      api.get<PaginatedResponse<StudentOption>>('/students', { params: { currentClassId: classId, status: 'active', page: 1, limit: 100 } }),
      api.get<SubjectOption[]>('/academic-management/subjects', { params: { classId } }),
    ]).then(([studentResponse, subjectResponse]) => {
      setStudents(studentResponse.data.data);
      setSubjects(subjectResponse.data);
    }).catch(() => notifications.show({ title: 'Class records unavailable', message: 'Could not load students or subjects for this class.', color: 'red' }));
  }, [classId]);

  useEffect(() => { void loadRecord(); }, [loadRecord]);

  const saveNote = async () => {
    if (!classId || !studentId) return;
    setSaving(true);
    try {
      await api.put('/daily-records/classes/' + classId + '/student-notes', { studentId, date, teacherRemarks });
      notifications.show({ title: 'Daily remarks saved', message: 'The daily record has been updated.', color: 'green' });
      await loadRecord();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not save remarks', message: response.response?.data?.message || 'Please try again.', color: 'red' });
    } finally { setSaving(false); }
  };

  const saveBasicSkill = async () => {
    if (!classId || !studentId || !subjectId || !skillKey.trim() || !skillName.trim()) return;
    setSaving(true);
    try {
      await api.post('/basic-skills', {
        studentId, classId, subjectId, skillKey: skillKey.trim(), skillName: skillName.trim(),
        level: Number(skillLevel), observedAt: new Date(date + 'T12:00:00').toISOString(),
        evidence: skillEvidence.trim() || undefined, nextStep: skillNextStep.trim() || undefined,
      });
      notifications.show({ title: 'Learning skill recorded', message: 'The observation was added to the student history.', color: 'green' });
      setSkillKey(''); setSkillName(''); setSkillEvidence(''); setSkillNextStep('');
      await loadRecord();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not save skill observation', message: response.response?.data?.message || 'Check the selected subject and skill details.', color: 'red' });
    } finally { setSaving(false); }
  };

  const saveHandwriting = async () => {
    if (!classId || !studentId) return;
    setSaving(true);
    try {
      await api.post('/handwriting', {
        studentId, classId, overallLevel: Number(handwritingLevel),
        criteria: Object.fromEntries(Object.entries(handwritingCriteria).map(([key, value]) => [key, Number(value)])),
        assessedAt: new Date(date + 'T12:00:00').toISOString(),
        remarks: handwritingRemarks.trim() || undefined,
        improvementGoal: improvementGoal.trim() || undefined,
      });
      notifications.show({ title: 'Handwriting assessment saved', message: 'The assessment was added to the student history.', color: 'green' });
      setHandwritingRemarks(''); setImprovementGoal('');
      await loadRecord();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not save handwriting assessment', message: response.response?.data?.message || 'Please check all five criteria.', color: 'red' });
    } finally { setSaving(false); }
  };

  const saveDiscipline = async () => {
    if (!classId || !studentId || !disciplineCategory.trim() || !disciplineObservation.trim()) return;
    setSaving(true);
    try {
      await api.post('/discipline', {
        studentId, classId, category: disciplineCategory.trim(), observation: disciplineObservation.trim(),
        positive: positiveObservation, observedAt: new Date(date + 'T12:00:00').toISOString(),
      });
      notifications.show({ title: 'Observation recorded', message: 'The daily observation has been saved.', color: 'green' });
      setDisciplineCategory(''); setDisciplineObservation(''); setPositiveObservation(false);
      await loadRecord();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not save observation', message: response.response?.data?.message || 'Please try again.', color: 'red' });
    } finally { setSaving(false); }
  };

  const classOptions = classes.map((item) => ({ value: item._id, label: item.className + ' · ' + item.section }));
  const studentOptions = students.map((item) => ({ value: item._id, label: (item.rollNumber ? item.rollNumber + '. ' : '') + [item.firstName, item.middleName, item.lastName].filter(Boolean).join(' ') + ' · ' + item.admissionNumber }));
  const subjectOptions = subjects.map((item) => ({ value: item._id, label: item.name + ' (' + item.code + ')' }));
  const formatAccuracy = record?.summary.evaluatedAccuracy === null || record?.summary.evaluatedAccuracy === undefined ? '—' : record.summary.evaluatedAccuracy.toFixed(1) + '%';

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Student performance</Text><Title order={2}>Daily learning record</Title></div>
        <Button variant="light" leftSection={<IconRefresh size={16} />} onClick={() => void loadRecord()} disabled={!studentId}>Refresh</Button>
      </div>

      <Card withBorder radius="lg" mb="lg">
        <Group grow align="end">
          <Select label="Class & section" placeholder="Select class" data={classOptions} value={classId} onChange={setClassId} searchable />
          <Select label="Student" placeholder="Select student" data={studentOptions} value={studentId} onChange={setStudentId} searchable disabled={!classId} />
          <TextInput type="date" label="Record date" value={date} onChange={(event) => setDate(event.currentTarget.value)} />
        </Group>
      </Card>

      {loading && <Text c="dimmed">Loading daily record…</Text>}
      {!loading && classId && !students.length && <Alert color="blue" title="No active students">There are no active students in this class.</Alert>}
      {!loading && studentId && record && (
        <>
          <Card withBorder radius="lg" mb="lg">
            <Group justify="space-between">
              <div>
                <Title order={3}>{[record.student.firstName, record.student.middleName, record.student.lastName].filter(Boolean).join(' ')}</Title>
                <Text size="sm" c="dimmed">Admission {record.student.admissionNumber} · {record.class.className} {record.class.section} · {date}</Text>
              </div>
              <Badge color={record.attendance?.status === 'present' ? 'green' : record.attendance?.status === 'absent' ? 'red' : 'gray'}>{record.attendance?.status || 'Attendance not marked'}</Badge>
            </Group>
            <SimpleGrid cols={{ base: 2, sm: 3, lg: 6 }} mt="lg">
              <div><Text size="xs" c="dimmed">Activities</Text><Title order={3}>{record.summary.assignments}</Title></div>
              <div><Text size="xs" c="dimmed">Submitted</Text><Title order={3}>{record.summary.submitted}</Title></div>
              <div><Text size="xs" c="dimmed">Evaluated</Text><Title order={3}>{record.summary.evaluated}</Title></div>
              <div><Text size="xs" c="dimmed">Awaiting check</Text><Title order={3}>{record.summary.awaitingEvaluation}</Title></div>
              <div><Text size="xs" c="dimmed">Missing homework</Text><Title order={3}>{record.summary.missingHomework}</Title></div>
              <div><Text size="xs" c="dimmed">Evaluated accuracy</Text><Title order={3}>{formatAccuracy}</Title></div>
            </SimpleGrid>
          </Card>

          <Tabs defaultValue="overview">
            <Tabs.List>
              <Tabs.Tab value="overview" leftSection={<IconClipboardCheck size={15} />}>Overview</Tabs.Tab>
              <Tabs.Tab value="skills">Basic skills</Tabs.Tab>
              <Tabs.Tab value="handwriting">Handwriting</Tabs.Tab>
              <Tabs.Tab value="discipline">Observations</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="overview" pt="md">
              <Stack gap="lg">
                <Card withBorder radius="lg">
                  <Title order={4} mb="md">Classwork & homework</Title>
                  {[...record.classwork, ...record.homework].length ? (
                    <Table.ScrollContainer minWidth={620}>
                      <Table striped>
                        <Table.Thead><Table.Tr><Table.Th>Activity</Table.Th><Table.Th>Period</Table.Th><Table.Th>Type</Table.Th><Table.Th>Status</Table.Th><Table.Th>Marks</Table.Th></Table.Tr></Table.Thead>
                        <Table.Tbody>
                          {[...record.classwork, ...record.homework].map((item) => (
                            <Table.Tr key={item.assignmentId}>
                              <Table.Td>{item.title}</Table.Td>
                              <Table.Td>{typeof item.periodId === 'object' && item.periodId ? 'P' + item.periodId.periodNumber + ' · ' + item.periodId.startTime : '—'}<Text size="xs" c="dimmed">{item.dayOfWeek || ''} {item.sessionType ? '· ' + item.sessionType.replaceAll('_', ' ') : ''}</Text></Table.Td>
                              <Table.Td>{record.classwork.some((entry) => entry.assignmentId === item.assignmentId) ? 'Classwork' : 'Homework'}</Table.Td>
                              <Table.Td><Badge color={item.status === 'evaluated' ? 'green' : item.status === 'missing' ? 'red' : 'blue'}>{item.status.replaceAll('_', ' ')}</Badge></Table.Td>
                              <Table.Td>{item.evaluation ? item.evaluation.marksAwarded + ' / ' + item.evaluation.totalMarks : '—'}</Table.Td>
                            </Table.Tr>
                          ))}
                        </Table.Tbody>
                      </Table>
                    </Table.ScrollContainer>
                  ) : <Text size="sm" c="dimmed">No classwork or homework recorded for this date.</Text>}
                </Card>
                <Card withBorder radius="lg">
                  <Title order={4} mb="sm">Teacher's daily remarks</Title>
                  <Textarea value={teacherRemarks} onChange={(event) => setTeacherRemarks(event.currentTarget.value)} minRows={3} maxLength={3000} />
                  <Group justify="flex-end" mt="sm"><Button loading={saving} onClick={() => void saveNote()}>Save daily remarks</Button></Group>
                </Card>
                <Card withBorder radius="lg">
                  <Title order={4} mb="md">Learning support and observations</Title>
                  <Text size="sm" c="dimmed" mb="xs">Active learning areas</Text>
                  {record.weaknesses.length ? record.weaknesses.map((item) => <Badge key={item.tag} mr="xs" mb="xs" color="orange" variant="light">{item.displayTag || item.tag} · {item.occurrenceCount}</Badge>) : <Text size="sm" c="dimmed">No active learning weaknesses recorded for this date.</Text>}
                  <Text size="sm" fw={600} mt="md">Discipline / positive observations</Text>
                  {record.disciplineObservations.map((item, index) => <Text key={index} size="sm" mt="xs">{item.positive ? 'Positive' : 'Observation'} · {item.category}: {item.observation}</Text>)}
                </Card>
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="skills" pt="md">
              <Stack gap="lg">
                <Card withBorder radius="lg">
                  <Title order={4} mb="md">Record a basic learning skill</Title>
                  <Group grow>
                    <Select label="Subject" data={subjectOptions} value={subjectId} onChange={setSubjectId} searchable />
                    <TextInput label="Skill key" placeholder="e.g. multiplication-tables" value={skillKey} onChange={(event) => setSkillKey(event.currentTarget.value)} />
                    <TextInput label="Skill name" placeholder="e.g. Multiplication tables" value={skillName} onChange={(event) => setSkillName(event.currentTarget.value)} />
                  </Group>
                  <Select mt="md" label="Observed level" data={skillLevels} value={skillLevel} onChange={(value) => value && setSkillLevel(value)} />
                  <Textarea mt="md" label="Evidence" value={skillEvidence} onChange={(event) => setSkillEvidence(event.currentTarget.value)} />
                  <Textarea mt="md" label="Next step" value={skillNextStep} onChange={(event) => setSkillNextStep(event.currentTarget.value)} />
                  <Group justify="flex-end" mt="md"><Button loading={saving} onClick={() => void saveBasicSkill()}>Save skill observation</Button></Group>
                </Card>
                <Card withBorder radius="lg">
                  <Title order={4} mb="md">Recorded skills</Title>
                  {record.learningSkills.length ? record.learningSkills.map((item, index) => (
                    <Group key={index} justify="space-between" py="xs">
                      <div><Text size="sm" fw={600}>{item.skillName}</Text><Text size="xs" c="dimmed">{item.evidence || item.nextStep || item.skillKey}</Text></div>
                      <Badge color={Number(item.level) >= 4 ? 'green' : Number(item.level) <= 2 ? 'orange' : 'blue'}>{item.level} / 5</Badge>
                    </Group>
                  )) : <Text size="sm" c="dimmed">No skill observations for this date.</Text>}
                </Card>
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="handwriting" pt="md">
              <Card withBorder radius="lg">
                <Title order={4} mb="md">Handwriting assessment</Title>
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                  {Object.entries(handwritingCriteria).map(([key, value]) => (
                    <Select key={key} label={key.replace(/[A-Z]/g, (letter) => ' ' + letter).replace(/^./, (letter) => letter.toUpperCase())} data={skillLevels} value={value} onChange={(next) => next && setHandwritingCriteria((current) => ({ ...current, [key]: next }))} />
                  ))}
                </SimpleGrid>
                <Select mt="md" label="Overall level" data={skillLevels} value={handwritingLevel} onChange={(value) => value && setHandwritingLevel(value)} />
                <Textarea mt="md" label="Remarks" value={handwritingRemarks} onChange={(event) => setHandwritingRemarks(event.currentTarget.value)} />
                <TextInput mt="md" label="Improvement goal" value={improvementGoal} onChange={(event) => setImprovementGoal(event.currentTarget.value)} />
                <Group justify="flex-end" mt="md"><Button loading={saving} onClick={() => void saveHandwriting()}>Save handwriting assessment</Button></Group>
                {record.handwriting.map((item, index) => <Text key={index} size="sm" mt="md">Overall level: {item.overallLevel}/5 · {item.remarks || item.improvementGoal || 'No remarks'}</Text>)}
              </Card>
            </Tabs.Panel>

            <Tabs.Panel value="discipline" pt="md">
              <Stack gap="lg">
                <Card withBorder radius="lg">
                  <Title order={4} mb="md">Record an observation</Title>
                  <TextInput label="Category" placeholder="e.g. Cooperation, participation, punctuality" value={disciplineCategory} onChange={(event) => setDisciplineCategory(event.currentTarget.value)} />
                  <Textarea mt="md" label="Factual observation" value={disciplineObservation} onChange={(event) => setDisciplineObservation(event.currentTarget.value)} minRows={3} />
                  <Checkbox mt="md" label="This is a positive observation" checked={positiveObservation} onChange={(event) => setPositiveObservation(event.currentTarget.checked)} />
                  <Group justify="flex-end" mt="md"><Button loading={saving} onClick={() => void saveDiscipline()}>Save observation</Button></Group>
                </Card>
                <Card withBorder radius="lg">
                  <Title order={4} mb="md">Recorded observations</Title>
                  {record.disciplineObservations.length ? record.disciplineObservations.map((item, index) => (
                    <Text key={index} size="sm" mt="xs">{item.positive ? 'Positive' : 'Observation'} · {item.category}: {item.observation} · {item.followUpStatus.replaceAll('_', ' ')}</Text>
                  )) : <Text size="sm" c="dimmed">No observations for this date.</Text>}
                </Card>
              </Stack>
            </Tabs.Panel>
          </Tabs>
        </>
      )}
      {!loading && classId && studentId && !record && <Alert color="yellow" title="Record not loaded">Choose another date or refresh the record.</Alert>}
    </div>
  );
}
