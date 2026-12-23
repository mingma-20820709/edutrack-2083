import { useCallback, useEffect, useState } from 'react';
import {
  Badge, Button, Card, Group, MultiSelect, NumberInput, Select,
  Stack, Table, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconPlus, IconRefresh } from '@tabler/icons-react';
import api from '../lib/api';
import type { PaginatedResponse, SchoolClass } from '../types';
import { useAuth } from '../lib/useAuth';

interface SubjectOption { _id: string; name: string; code: string }
interface TopicOption { _id: string; title: string; chapterNumber?: string; order: number }
interface QuestionRow {
  _id: string;
  questionText: string;
  questionType: string;
  assessmentMode?: string;
  assessmentCriteria?: string[];
  difficulty: string;
  marks: number;
  status: string;
  subjectId: { name: string; code: string } | string;
  topicId: { title: string; chapterNumber?: string } | string;
}
const questionTypes = [
  { value: 'mcq', label: 'Multiple choice' },
  { value: 'true_false', label: 'True / False' },
  { value: 'short_answer', label: 'Short answer' },
  { value: 'long_answer', label: 'Long answer' },
  { value: 'mathematical', label: 'Mathematical' },
  { value: 'fill_blank', label: 'Fill in the blank' },
  { value: 'diagram', label: 'Diagram-based' },
  { value: 'practical', label: 'Practical' },
];
const readCriteria = [
  { value: 'memorization', label: 'Memorization' }, { value: 'meaning', label: 'Understanding meaning' },
  { value: 'fluency', label: 'Reading fluency' }, { value: 'pronunciation', label: 'Pronunciation' },
  { value: 'recall', label: 'Recall' },
];
const writeCriteria = [
  { value: 'correctness', label: 'Answer correctness' }, { value: 'independence', label: 'Independent work / help required' },
  { value: 'working_steps', label: 'Working steps' }, { value: 'handwriting', label: 'Handwriting' },
  { value: 'letter_formation', label: 'Letter formation' }, { value: 'spacing', label: 'Spacing' },
  { value: 'alignment', label: 'Alignment' }, { value: 'presentation', label: 'Presentation and corrections' },
];
const subjectQuestionFormats: Record<string, string[]> = {
  mathematics: ['mathematical', 'short_answer', 'long_answer', 'fill_blank', 'mcq', 'diagram', 'practical'],
  math: ['mathematical', 'short_answer', 'long_answer', 'fill_blank', 'mcq', 'diagram', 'practical'],
  english: ['short_answer', 'long_answer', 'fill_blank', 'mcq', 'true_false', 'practical', 'diagram'],
  nepali: ['short_answer', 'long_answer', 'fill_blank', 'mcq', 'true_false', 'practical'],
  science: ['mcq', 'true_false', 'short_answer', 'long_answer', 'fill_blank', 'diagram', 'practical'],
  'social studies': ['mcq', 'true_false', 'short_answer', 'long_answer', 'fill_blank', 'diagram'],
  social: ['mcq', 'true_false', 'short_answer', 'long_answer', 'fill_blank', 'diagram'],
  computer: ['mcq', 'true_false', 'short_answer', 'long_answer', 'fill_blank', 'practical'],
};
const academicRoles = ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator'];

export function AssessmentQuestionBankPage() {
  const { user } = useAuth();
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [topics, setTopics] = useState<TopicOption[]>([]);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [classId, setClassId] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [questionType, setQuestionType] = useState('mcq');
  const [assessmentMode, setAssessmentMode] = useState('write_only');
  const [assessmentCriteria, setAssessmentCriteria] = useState<string[]>(['correctness', 'independence', 'handwriting']);
  const [questionText, setQuestionText] = useState('');
  const [questionLatex, setQuestionLatex] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [marks, setMarks] = useState<number>(1);
  const [negativeMarks, setNegativeMarks] = useState<number>(0);
  const [optionTexts, setOptionTexts] = useState(['', '', '', '']);
  const [correctOptionKey, setCorrectOptionKey] = useState('A');
  const [trueFalseAnswer, setTrueFalseAnswer] = useState('true');
  const [answerText, setAnswerText] = useState('');
  const [explanation, setExplanation] = useState('');
  const [tags, setTags] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [chapterNumber, setChapterNumber] = useState('');
  const [topicOrder, setTopicOrder] = useState<number>(1);
  const [saving, setSaving] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSavingTopic, setIsSavingTopic] = useState(false);

  const isAcademicStaff = academicRoles.includes(user?.role ?? '');
  const selectedSubjectName = subjects.find((item) => item._id === subjectId)?.name.toLowerCase().trim() ?? '';
  const subjectFormatKey = Object.keys(subjectQuestionFormats).find((key) => selectedSubjectName.includes(key));
  const recommendedQuestionTypes = subjectFormatKey ? subjectQuestionFormats[subjectFormatKey] : questionTypes.map((item) => item.value);
  const availableQuestionTypes = questionTypes.filter((item) => recommendedQuestionTypes.includes(item.value));
  const availableAssessmentCriteria = assessmentMode === 'read_only' ? readCriteria
    : assessmentMode === 'write_only' ? writeCriteria : [...readCriteria, ...writeCriteria];

  useEffect(() => {
    if (recommendedQuestionTypes.length > 0 && !recommendedQuestionTypes.includes(questionType)) {
      setQuestionType(recommendedQuestionTypes[0]);
    }
  }, [subjectId, recommendedQuestionTypes.join('|')]);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<PaginatedResponse<QuestionRow>>('/questions', {
        params: { page: 1, limit: 100, classId: classId || undefined, subjectId: subjectId || undefined },
      });
      setQuestions(data.data);
    } catch {
      notifications.show({ title: 'Question bank unavailable', message: 'Could not load questions.', color: 'red' });
    } finally { setLoading(false); }
  }, [classId, subjectId]);

  useEffect(() => {
    api.get<PaginatedResponse<SchoolClass>>('/classes', { params: { page: 1, limit: 100, isActive: true } })
      .then(({ data }) => setClasses(data.data))
      .catch(() => notifications.show({ title: 'Classes unavailable', message: 'Could not load classes.', color: 'red' }));
    void loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    setSubjectId(null);
    setTopicId(null);
    setTopics([]);
    api.get<SubjectOption[]>('/academic-management/subjects', { params: classId ? { classId } : {} })
      .then(({ data }) => setSubjects(data))
      .catch(() => setSubjects([]));
  }, [classId]);

  useEffect(() => {
    if (!subjectId) {
      setTopics([]);
      setTopicId(null);
      return;
    }
    api.get<TopicOption[]>('/topics', { params: { subjectId, classId: classId || undefined } })
      .then(({ data }) => setTopics(data))
      .catch(() => {
        setTopics([]);
        notifications.show({ title: 'Topics unavailable', message: 'No topics could be loaded for this subject.', color: 'yellow' });
      });
  }, [subjectId, classId]);

  const saveTopic = async () => {
    if (!subjectId || !topicTitle.trim()) return;
    setIsSavingTopic(true);
    try {
      await api.post('/topics', {
        subjectId, title: topicTitle.trim(), chapterNumber: chapterNumber.trim() || undefined, order: topicOrder,
      });
      notifications.show({ title: 'Topic created', message: 'The topic is ready for questions.', color: 'green' });
      setTopicTitle('');
      setChapterNumber('');
      const { data } = await api.get<TopicOption[]>('/topics', { params: { subjectId, classId: classId || undefined } });
      setTopics(data);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not create topic', message: response.response?.data?.message || 'Check the topic details.', color: 'red' });
    } finally { setIsSavingTopic(false); }
  };

  const saveQuestion = async (publishNow: boolean) => {
    if (!subjectId || !topicId || !questionText.trim() || (!classId && !isAcademicStaff)) {
      notifications.show({ title: 'Complete the question details', message: 'Choose a class (teachers), subject, topic and question text.', color: 'red' });
      return;
    }
    const options = questionType === 'mcq'
      ? optionTexts.map((text, index) => ({ key: String.fromCharCode(65 + index), text: text.trim() })).filter((item) => item.text)
      : [];
    const answerKey = questionType === 'mcq'
      ? { correctOptionKey }
      : questionType === 'true_false'
        ? { value: trueFalseAnswer }
        : answerText.trim() ? { answer: answerText.trim() } : undefined;
    if (questionType === 'mcq' && (options.length < 2 || !options.some((option) => option.key === correctOptionKey))) {
      notifications.show({ title: 'MCQ options required', message: 'Add at least two options and choose the correct option.', color: 'red' });
      return;
    }
    const payload: Record<string, unknown> = {
      subjectId, topicId, classIds: classId ? [classId] : [],
      questionType, assessmentMode, assessmentCriteria, questionText: questionText.trim(),
      questionLatex: questionLatex.trim() || undefined,
      options, answerKey, explanation: explanation.trim() || undefined,
      difficulty, marks, negativeMarks,
      tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
    };
    setSaving(true);
    try {
      const { data } = await api.post<QuestionRow>('/questions', payload);
      if (publishNow) await api.patch('/questions/' + data._id + '/publish');
      notifications.show({ title: publishNow ? 'Question published' : 'Draft saved', message: 'Question bank updated.', color: 'green' });
      setQuestionText('');
      setQuestionLatex('');
      setAnswerText('');
      setExplanation('');
      setTags('');
      setOptionTexts(['', '', '', '']);
      await loadQuestions();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({ title: 'Could not save question', message: Array.isArray(message) ? message.join(', ') : message || 'Check the question details.', color: 'red' });
    } finally { setSaving(false); }
  };

  const publishQuestion = async (question: QuestionRow) => {
    setPublishingId(question._id);
    try {
      await api.patch('/questions/' + question._id + '/publish');
      notifications.show({ title: 'Question published', message: 'It can now be included in classwork and homework.', color: 'green' });
      await loadQuestions();
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not publish question', message: response.response?.data?.message || 'Check the answer key and question details.', color: 'red' });
    } finally { setPublishingId(null); }
  };

  const classOptions = classes.map((item) => ({ value: item._id, label: item.className + ' · ' + item.section }));
  const subjectOptions = subjects.map((item) => ({ value: item._id, label: item.name + ' (' + item.code + ')' }));
  const topicOptions = topics.map((item) => ({ value: item._id, label: (item.chapterNumber ? item.chapterNumber + ' · ' : '') + item.title }));

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Teaching & assessment</Text><Title order={2}>Assessment question bank</Title></div>
        <Button variant="light" leftSection={<IconRefresh size={16} />} onClick={() => void loadQuestions()}>Refresh</Button>
      </div>
      <Card withBorder radius="lg" mb="lg">
        <Title order={3} mb="md">Create a question</Title>
        <Stack gap="md">
          <Group grow>
            <Select label="Class" placeholder="Select class" data={classOptions} value={classId} onChange={setClassId} searchable clearable />
            <Select label="Subject" placeholder="Select subject" data={subjectOptions} value={subjectId} onChange={setSubjectId} searchable />
            <Select label="Topic" placeholder="Select topic" data={topicOptions} value={topicId} onChange={setTopicId} searchable disabled={!subjectId} />
          </Group>
          {isAcademicStaff && subjectId && (
            <Card withBorder radius="md" bg="gray.0">
              <Text fw={600} size="sm" mb="xs">Add a topic to this subject</Text>
              <Group grow>
                <TextInput label="Topic title" value={topicTitle} onChange={(event) => setTopicTitle(event.currentTarget.value)} />
                <TextInput label="Chapter number (optional)" value={chapterNumber} onChange={(event) => setChapterNumber(event.currentTarget.value)} />
                <NumberInput label="Order" min={0} value={topicOrder} onChange={(value) => setTopicOrder(typeof value === 'number' ? value : 1)} />
                <Button mt="xl" loading={isSavingTopic} onClick={() => void saveTopic()}>Add topic</Button>
              </Group>
            </Card>
          )}
          <Group grow>
            <Select label="Question format for this subject" data={availableQuestionTypes} value={questionType} onChange={(value) => value && setQuestionType(value)} />
            <Select label="Difficulty" data={[{ value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }]} value={difficulty} onChange={(value) => value && setDifficulty(value)} />
            <NumberInput label="Marks" min={0.1} max={1000} value={marks} onChange={(value) => setMarks(typeof value === 'number' ? value : 1)} />
            <NumberInput label="Negative marks" min={0} max={1000} value={negativeMarks} onChange={(value) => setNegativeMarks(typeof value === 'number' ? value : 0)} />
          </Group>
          <Group grow>
            <Select label="Assessment mode" data={[
              { value: 'read_only', label: 'Read only' }, { value: 'write_only', label: 'Write only' },
              { value: 'both', label: 'Reading and writing' },
            ]} value={assessmentMode} onChange={(value) => {
              if (!value) return;
              setAssessmentMode(value);
              setAssessmentCriteria(value === 'read_only' ? ['memorization', 'meaning', 'fluency', 'recall']
                : value === 'write_only' ? ['correctness', 'independence', 'handwriting', 'presentation']
                : ['meaning', 'fluency', 'correctness', 'independence', 'handwriting']);
            }} />
            <MultiSelect label="Assessment criteria" data={availableAssessmentCriteria} value={assessmentCriteria} onChange={setAssessmentCriteria}
              searchable clearable placeholder="Choose what the teacher should observe" />
          </Group>
          <Text size="xs" c="dimmed">Recommended question formats adapt to the selected subject. Assessment criteria are stored with the question and copied into assignments.</Text>
          <Textarea label="Question text" value={questionText} onChange={(event) => setQuestionText(event.currentTarget.value)} minRows={3} />
          <Textarea label="Mathematical expression (LaTeX, optional)" value={questionLatex} onChange={(event) => setQuestionLatex(event.currentTarget.value)} minRows={2} />
          {questionType === 'mcq' && (
            <Card withBorder radius="md">
              <Text fw={600} size="sm" mb="sm">Answer options</Text>
              <Stack gap="xs">
                {optionTexts.map((value, index) => (
                  <Group key={index} grow>
                    <TextInput label={'Option ' + String.fromCharCode(65 + index)} value={value} onChange={(event) => setOptionTexts((current) => current.map((item, itemIndex) => itemIndex === index ? event.currentTarget.value : item))} />
                  </Group>
                ))}
              </Stack>
              <Select mt="sm" label="Correct option" data={['A', 'B', 'C', 'D'].filter((_, index) => Boolean(optionTexts[index].trim())).map((key) => ({ value: key, label: 'Option ' + key }))} value={correctOptionKey} onChange={(value) => value && setCorrectOptionKey(value)} />
            </Card>
          )}
          {questionType === 'true_false' && (
            <Select label="Correct answer" data={[{ value: 'true', label: 'True' }, { value: 'false', label: 'False' }]} value={trueFalseAnswer} onChange={(value) => value && setTrueFalseAnswer(value)} />
          )}
          {!['mcq', 'true_false'].includes(questionType) && <Textarea label="Answer key (optional)" value={answerText} onChange={(event) => setAnswerText(event.currentTarget.value)} minRows={2} />}
          <Textarea label="Explanation (optional)" value={explanation} onChange={(event) => setExplanation(event.currentTarget.value)} minRows={2} />
          <TextInput label="Search tags (comma separated)" value={tags} onChange={(event) => setTags(event.currentTarget.value)} />
          <Group justify="flex-end">
            <Button variant="default" loading={saving} onClick={() => void saveQuestion(false)}>Save draft</Button>
            <Button leftSection={<IconPlus size={16} />} loading={saving} onClick={() => void saveQuestion(true)}>Create & publish</Button>
          </Group>
        </Stack>
      </Card>

      <Card withBorder radius="lg">
        <Group justify="space-between" mb="md"><Title order={3}>Questions</Title><Badge variant="light">{questions.length} shown</Badge></Group>
        <Table.ScrollContainer minWidth={760}>
          <Table striped highlightOnHover>
            <Table.Thead><Table.Tr><Table.Th>Question</Table.Th><Table.Th>Subject</Table.Th><Table.Th>Topic</Table.Th><Table.Th>Type</Table.Th><Table.Th>Assessment</Table.Th><Table.Th>Difficulty</Table.Th><Table.Th>Marks</Table.Th><Table.Th>Status</Table.Th><Table.Th>Action</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {questions.map((item) => (
                <Table.Tr key={item._id}>
                  <Table.Td><Text size="sm" fw={600} lineClamp={2}>{item.questionText}</Text></Table.Td>
                  <Table.Td>{typeof item.subjectId === 'string' ? item.subjectId : item.subjectId.name}</Table.Td>
                  <Table.Td>{typeof item.topicId === 'string' ? item.topicId : item.topicId.title}</Table.Td>
                  <Table.Td>{item.questionType}</Table.Td><Table.Td><Badge variant="light">{(item.assessmentMode || 'write_only').replaceAll('_', ' ')}</Badge></Table.Td><Table.Td>{item.difficulty}</Table.Td><Table.Td>{item.marks}</Table.Td>
                  <Table.Td><Badge color={item.status === 'published' ? 'green' : 'yellow'}>{item.status}</Badge></Table.Td>
                  <Table.Td>{item.status === 'draft' && <Button size="xs" loading={publishingId === item._id} onClick={() => void publishQuestion(item)}>Publish</Button>}</Table.Td>
                </Table.Tr>
              ))}
              {!questions.length && !loading && <Table.Tr><Table.Td colSpan={9}><Text c="dimmed" ta="center">No questions found for the selected filters.</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>
    </div>
  );
}
