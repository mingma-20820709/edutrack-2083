import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Group,
  Modal,
  NumberInput,
  Pagination,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import { IconBook, IconCheck, IconEdit, IconHistory, IconPlus, IconSearch, IconTrash } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../../lib/api';
import type {
  PaginatedResponse,
  Question,
  QuestionCategory,
  QuestionDifficulty,
  QuestionForm,
  QuestionLanguage,
  QuestionType,
  QuestionVisibility,
} from '../../types';
import { useAuth } from '../../lib/useAuth';

const emptyForm: QuestionForm = {
  text: '',
  textNepali: '',
  type: 'mcq',
  options: [
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
  ],
  correctAnswer: '',
  correctAnswerNepali: '',
  explanation: '',
  explanationNepali: '',
  category: 'subject_wise',
  subject: '',
  classLevel: '',
  topic: '',
  difficulty: 'medium',
  language: 'english',
  marks: 1,
  negativeMarks: 0,
  timeLimitSeconds: '',
  mediaUrl: '',
  mediaType: '',
  visibility: 'school_wide',
};

const typeLabels: Record<QuestionType, string> = {
  mcq: 'Single choice (MCQ)',
  single_choice: 'Single choice',
  multiple_choice: 'Multiple correct answers',
  true_false: 'True / False',
  fill_blank: 'Fill in the blanks',
  short_answer: 'Short answer',
  essay: 'Essay',
  image_based: 'Image-based',
  audio_based: 'Audio-based',
  video_based: 'Video-based',
  matching: 'Matching',
  numerical: 'Numerical answer',
};

const categoryLabels: Record<QuestionCategory, string> = {
  subject_wise: 'Subject-wise',
  general_knowledge: 'General Knowledge',
  computer_technology: 'Computer & Technology',
  sports: 'Sports',
  religion_culture: 'Religion & Culture',
  health_environment: 'Health & Environment',
};

const difficultyColor: Record<QuestionDifficulty, string> = {
  easy: 'teal',
  medium: 'blue',
  hard: 'red',
  mixed: 'indigo',
};

const choiceTypes: QuestionType[] = ['mcq', 'single_choice', 'multiple_choice', 'image_based', 'audio_based', 'video_based'];

export function QuestionBankPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canApprove = ['admin', 'academic_coordinator', 'academic_head', 'principal'].includes(user?.role ?? '');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState<string | null>(null);
  const [category, setCategory] = useState<QuestionCategory | null>(null);
  const [classLevel, setClassLevel] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<QuestionDifficulty | null>(null);
  const [language, setLanguage] = useState<QuestionLanguage | null>(null);
  const [isApproved, setIsApproved] = useState<boolean | null>(null);
  const [limit, setLimit] = useState('20');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<QuestionForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [historyQuestion, setHistoryQuestion] = useState<Question | null>(null);

  const load = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const { data } = await api.get<PaginatedResponse<Question>>('/quiz/questions', {
          params: {
            page,
            limit: Number(limit),
            search: query || undefined,
            subject: subject || undefined,
            category: category || undefined,
            classLevel: classLevel || undefined,
            difficulty: difficulty || undefined,
            language: language || undefined,
            isApproved: isApproved !== null ? String(isApproved) : undefined,
            sortBy: 'createdAt',
            sortOrder,
          },
        });
        setQuestions(data.data);
        setPagination(data.pagination);
      } finally {
        setLoading(false);
      }
    },
    [query, classLevel, difficulty, language, subject, category, limit, sortOrder, isApproved],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const subjectColor = (value: string) => {
    const map: Record<string, string> = {
      mathematics: 'indigo',
      science: 'green',
      english: 'blue',
      nepali: 'orange',
      'social studies': 'purple',
      'computer science': 'cyan',
      general: 'gray',
    };
    return map[value.toLowerCase()] || 'gray';
  };

  const saveQuestion = async () => {
    const hasOptions = choiceTypes.includes(form.type);
    const options = hasOptions ? form.options.filter((o) => o.text.trim()) : [];
    if (!form.text.trim()) return notifications.show({ title: 'Question text required', message: 'Enter the question text.', color: 'red' });
    if (!form.subject.trim()) return notifications.show({ title: 'Subject required', message: 'Choose a subject.', color: 'red' });
    if (!form.classLevel.trim()) return notifications.show({ title: 'Class level required', message: 'Enter a class level.', color: 'red' });
    if (hasOptions && options.length === 0) return notifications.show({ title: 'Add at least one option', message: 'Provide options for this question.', color: 'red' });
    if (hasOptions && !options.some((o) => o.isCorrect)) return notifications.show({ title: 'Mark a correct option', message: 'Mark at least one option as correct.', color: 'red' });
    if (!hasOptions && !form.correctAnswer.trim()) return notifications.show({ title: 'Correct answer required', message: 'Enter the correct answer.', color: 'red' });

    const derivedCorrect = hasOptions
      ? options
          .filter((o) => o.isCorrect)
          .map((o) => o.text.trim())
          .join(', ')
      : form.correctAnswer.trim();

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        text: form.text.trim(),
        textNepali: form.textNepali.trim() || undefined,
        type: form.type,
        category: form.category,
        subject: form.subject.trim(),
        classLevel: form.classLevel.trim(),
        topic: form.topic.trim() || undefined,
        difficulty: form.difficulty,
        language: form.language,
        correctAnswer: derivedCorrect,
        correctAnswerNepali: form.correctAnswerNepali.trim() || undefined,
        explanation: form.explanation.trim() || undefined,
        explanationNepali: form.explanationNepali.trim() || undefined,
        marks: form.marks || 1,
        negativeMarks: form.negativeMarks || 0,
        timeLimitSeconds: form.timeLimitSeconds ? Number(form.timeLimitSeconds) : undefined,
        mediaUrl: form.mediaUrl.trim() || undefined,
        mediaType: form.mediaType || undefined,
        visibility: form.visibility,
      };
      if (hasOptions) {
        payload.options = options.map((o) => ({ text: o.text.trim(), textNepali: o.textNepali?.trim() || undefined, isCorrect: !!o.isCorrect }));
      }

      if (editingId) {
        await api.patch(`/quiz/questions/${editingId}`, payload);
        notifications.show({ title: 'Question updated', message: 'Revision saved.', color: 'green' });
      } else {
        await api.post('/quiz/questions', payload);
        notifications.show({ title: 'Question created', message: 'Saved and awaiting approval.', color: 'green' });
      }
      setCreateOpen(false);
      setEditingId(null);
      setForm({ ...emptyForm });
      await load(editingId ? pagination.page : 1);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({
        title: editingId ? 'Could not update question' : 'Could not create question',
        message: response.response?.data?.message || 'Unknown error',
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  };

  const editQuestion = (question: Question) => {
    setEditingId(question._id);
    setForm({
      text: question.text,
      textNepali: question.textNepali ?? '',
      type: question.type,
      options: question.options?.length
        ? question.options.map((o) => ({ text: o.text, textNepali: o.textNepali ?? '', isCorrect: o.isCorrect }))
        : [
            { text: '', isCorrect: false },
            { text: '', isCorrect: false },
          ],
      correctAnswer: question.correctAnswer,
      correctAnswerNepali: question.correctAnswerNepali ?? '',
      explanation: question.explanation ?? '',
      explanationNepali: question.explanationNepali ?? '',
      category: question.category ?? 'subject_wise',
      subject: question.subject,
      classLevel: question.classLevel,
      topic: question.topic ?? '',
      difficulty: question.difficulty,
      language: question.language,
      marks: question.marks ?? 1,
      negativeMarks: question.negativeMarks ?? 0,
      timeLimitSeconds: question.timeLimitSeconds ?? '',
      mediaUrl: question.mediaUrl ?? '',
      mediaType: question.mediaType ?? '',
      visibility: question.visibility ?? 'school_wide',
    });
    setCreateOpen(true);
  };

  const toggleApproval = async (question: Question, next: boolean) => {
    try {
      await api.patch(`/quiz/questions/${question._id}/approve`, { isApproved: next });
      notifications.show({ title: `Question ${next ? 'approved' : 'returned for revision'}`, message: 'Approval status updated.', color: 'green' });
      await load(pagination.page);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Approval update failed', message: response.response?.data?.message || 'Unknown error', color: 'red' });
    }
  };

  const shareQuestion = async (question: Question) => {
    try {
      await api.post(`/quiz/questions/${question._id}/share`);
      notifications.show({
        title: 'Submitted to shared library',
        message: 'This approved question has been submitted for platform-owner review.',
        color: 'green',
      });
      await load(pagination.page);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({
        title: 'Could not share question',
        message: response.response?.data?.message || 'Unknown error',
        color: 'red',
      });
    }
  };

  const removeQuestion = async (question: Question) => {
    if (!window.confirm(`Delete question "${question.text.slice(0, 60)}"?`)) return;
    try {
      await api.delete(`/quiz/questions/${question._id}`);
      notifications.show({ title: 'Question deleted', message: 'Removed from the question bank.', color: 'green' });
      await load(pagination.page);
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not delete question', message: response.response?.data?.message || 'Unknown error', color: 'red' });
    }
  };

  return (
    <div className="page quiz-page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">Quiz & Event Management</Text>
          <Title order={2}>Question bank</Title>
          <Text c="dimmed" mt={6}>Create, review, version, and approve questions across subjects and competition categories.</Text>
        </div>
        {(isAdmin || ['teacher', 'eca_coordinator', 'quiz_club_coach', 'academic_coordinator', 'academic_head'].includes(user?.role || '')) && (
          <Button
            leftSection={<IconPlus size={18} />}
            onClick={() => {
              setForm({ ...emptyForm });
              setEditingId(null);
              setCreateOpen(true);
            }}
          >
            Add question
          </Button>
        )}
      </div>

      <Card padding="lg" radius="lg" withBorder mb="lg">
        <div className="question-filter-grid">
          <TextInput
            label="Search"
            leftSection={<IconSearch size={16} />}
            placeholder="Question text or topic..."
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') setQuery(search.trim());
            }}
          />
          <Button variant="light" mt="auto" onClick={() => setQuery(search.trim())}>Search</Button>
          <Select
            label="Category"
            placeholder="All categories"
            clearable
            value={category}
            onChange={(v) => setCategory((v as QuestionCategory) || null)}
            data={Object.entries(categoryLabels).map(([value, label]) => ({ value, label }))}
          />
          <Select
            label="Subject"
            placeholder="All subjects"
            clearable
            value={subject}
            onChange={setSubject}
            data={['Nepali', 'English', 'Mathematics', 'Science and Environment', 'Science and Technology', 'Social Studies', 'Health and Physical Education', 'Computer Science', 'Optional Mathematics', 'General Knowledge'].map(
              (v) => ({ value: v, label: v }),
            )}
          />
          <Select
            label="Class level"
            placeholder="All classes"
            clearable
            value={classLevel}
            onChange={setClassLevel}
            data={['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map((v) => ({ value: `Class ${v}`, label: `Class ${v}` }))}
          />
          <Select
            label="Difficulty"
            placeholder="All"
            clearable
            value={difficulty}
            onChange={(v) => setDifficulty((v as QuestionDifficulty) || null)}
            data={['easy', 'medium', 'hard', 'mixed'].map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))}
          />
          <Select
            label="Language"
            placeholder="All"
            clearable
            value={language}
            onChange={(v) => setLanguage((v as QuestionLanguage) || null)}
            data={['english', 'nepali', 'bilingual'].map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))}
          />
          <Select
            label="Approval"
            placeholder="All"
            clearable
            value={isApproved !== null ? String(isApproved) : null}
            onChange={(value) => setIsApproved(value === null ? null : value === 'true')}
            data={[
              { value: 'true', label: 'Approved' },
              { value: 'false', label: 'Pending' },
            ]}
          />
          <Select
            label="Per page"
            value={limit}
            onChange={(value) => value && setLimit(value)}
            data={['10', '20', '50', '100'].map((v) => ({ value: v, label: `${v} per page` }))}
          />
          <Button mt="auto" variant="light" leftSection={<IconBook size={16} />} onClick={() => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}>
            {sortOrder === 'asc' ? 'Oldest first' : 'Newest first'}
          </Button>
        </div>
      </Card>

      <Card padding="lg" radius="lg" withBorder>
        <Table.ScrollContainer minWidth={980}>
          <Table verticalSpacing="md" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Question</Table.Th>
                <Table.Th>Type</Table.Th>
                <Table.Th>Subject & Category</Table.Th>
                <Table.Th>Class</Table.Th>
                <Table.Th>Difficulty</Table.Th>
                <Table.Th>Marks</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {questions.map((question) => (
                <Table.Tr key={question._id}>
                  <Table.Td>
                    <Text size="sm" fw={500}>{question.text}</Text>
                    {question.textNepali && <Text size="sm" c="dimmed">{question.textNepali}</Text>}
                    <Group gap="xs" mt={4}>
                      {question.topic && <Text size="xs" c="dimmed">· {question.topic}</Text>}
                      {(question.version ?? 1) > 1 && <Badge size="xs" variant="dot">v{question.version}</Badge>}
                      {question.visibility && question.visibility !== 'school_wide' && (
                        <Badge size="xs" variant="outline">{question.visibility.replace('_', ' ')}</Badge>
                      )}
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Badge variant="light" size="xs">{typeLabels[question.type] || question.type}</Badge>
                  </Table.Td>
                  <Table.Td>
                    <Badge color={subjectColor(question.subject)} variant="light" size="xs">{question.subject}</Badge>
                    {question.category && (
                      <Text size="xs" c="dimmed" mt={2}>{categoryLabels[question.category] || question.category}</Text>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" ff="monospace">{question.classLevel}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Badge color={difficultyColor[question.difficulty]} variant="dot" size="xs" tt="capitalize">
                      {question.difficulty}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs">+{question.marks ?? 1} / -{question.negativeMarks ?? 0}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Stack gap={4}>
                      <Badge color={question.isApproved ? 'teal' : 'yellow'} variant="light" size="xs">
                        {question.isApproved ? 'Approved' : 'Pending'}
                      </Badge>
                      {question.sharingStatus && (
                        <Badge
                          color={question.sharingStatus === 'approved' ? 'teal' : question.sharingStatus === 'rejected' ? 'red' : 'blue'}
                          variant="outline"
                          size="xs"
                        >
                          Shared: {question.sharingStatus}
                        </Badge>
                      )}
                      {question.sharingStatus === 'rejected' && question.sharingReviewNote && (
                        <Text size="xs" c="red" maw={220} style={{ whiteSpace: 'normal' }}>
                          Review note: {question.sharingReviewNote}
                        </Text>
                      )}
                    </Stack>
                  </Table.Td>
                  <Table.Td>
                    <Group justify="flex-end" gap="xs">
                      <Button variant="subtle" size="xs" leftSection={<IconEdit size={14} />} onClick={() => editQuestion(question)}>
                        Edit
                      </Button>
                      {(question.revisions?.length ?? 0) > 0 && (
                        <Button
                          variant="subtle"
                          size="xs"
                          leftSection={<IconHistory size={14} />}
                          onClick={() => setHistoryQuestion(question)}
                        >
                          History ({question.revisions?.length})
                        </Button>
                      )}
                      {question.isApproved && (
                        <Button
                          variant="light"
                          size="xs"
                          disabled={question.sharingStatus === 'pending' || question.sharingStatus === 'approved'}
                          onClick={() => void shareQuestion(question)}
                        >
                          {question.sharingStatus === 'pending'
                            ? 'Awaiting review'
                            : question.sharingStatus === 'approved'
                              ? 'Shared'
                              : question.sharingStatus === 'rejected'
                                ? 'Resubmit'
                                : 'Share'}
                        </Button>
                      )}
                      {canApprove && (
                        <Button
                          variant={question.isApproved ? 'default' : 'subtle'}
                          size="xs"
                          color={question.isApproved ? 'gray' : 'green'}
                          leftSection={<IconCheck size={14} />}
                          onClick={() => void toggleApproval(question, !question.isApproved)}
                        >
                          {question.isApproved ? 'Revoke' : 'Approve'}
                        </Button>
                      )}
                      {isAdmin && (
                        <Button variant="subtle" size="xs" color="red" leftSection={<IconTrash size={14} />} onClick={() => void removeQuestion(question)} />
                      )}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
              {!loading && questions.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={8}><Text ta="center" c="dimmed" py="xl">No questions found</Text></Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>

      <Group justify="space-between" p="md">
        <Text size="sm" c="dimmed">{pagination.total} questions · {pagination.limit} per page</Text>
        <Pagination value={pagination.page} total={Math.max(1, pagination.totalPages)} onChange={(page) => void load(page)} />
      </Group>

      <Modal
        opened={createOpen}
        onClose={() => setCreateOpen(false)}
        title={editingId ? 'Edit question (creates revision)' : 'Add question'}
        centered
        size="xl"
      >
        <Stack gap="sm">
          <Textarea
            label="Question text"
            required
            autosize
            minRows={2}
            value={form.text}
            onChange={(event) => setForm({ ...form, text: event.currentTarget.value })}
          />
          <Textarea
            label="प्रश्न (नेपाली)"
            autosize
            minRows={2}
            value={form.textNepali}
            onChange={(event) => setForm({ ...form, textNepali: event.currentTarget.value })}
          />
          <Group grow>
            <Select
              label="Question type"
              required
              value={form.type}
              onChange={(value) => value && setForm({ ...form, type: value as QuestionType })}
              data={Object.entries(typeLabels).map(([value, label]) => ({ value, label }))}
            />
            <Select
              label="Category"
              value={form.category}
              onChange={(value) => value && setForm({ ...form, category: value as QuestionCategory })}
              data={Object.entries(categoryLabels).map(([value, label]) => ({ value, label }))}
            />
            <Select
              label="Visibility"
              value={form.visibility}
              onChange={(value) => value && setForm({ ...form, visibility: value as QuestionVisibility })}
              data={[
                { value: 'school_wide', label: 'School-wide' },
                { value: 'private', label: 'Private (only me)' },
                { value: 'event_specific', label: 'Event-specific' },
              ]}
            />
          </Group>
          <Group grow>
            <Select
              label="Subject"
              required
              searchable
              value={form.subject}
              onChange={(value) => value && setForm({ ...form, subject: value })}
              data={['Nepali', 'English', 'Mathematics', 'Science and Environment', 'Science and Technology', 'Social Studies', 'Health and Physical Education', 'Computer Science', 'Optional Mathematics', 'General Knowledge'].map(
                (v) => ({ value: v, label: v }),
              )}
            />
            <TextInput
              label="Class level"
              placeholder="e.g. 7"
              required
              value={form.classLevel}
              onChange={(event) => setForm({ ...form, classLevel: event.currentTarget.value })}
            />
            <TextInput
              label="Topic (optional)"
              value={form.topic}
              onChange={(event) => setForm({ ...form, topic: event.currentTarget.value })}
            />
          </Group>
          <Group grow>
            <Select
              label="Difficulty"
              required
              value={form.difficulty}
              onChange={(value) => value && setForm({ ...form, difficulty: value as QuestionDifficulty })}
              data={['easy', 'medium', 'hard', 'mixed'].map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))}
            />
            <Select
              label="Language"
              required
              value={form.language}
              onChange={(value) => value && setForm({ ...form, language: value as QuestionLanguage })}
              data={['english', 'nepali', 'bilingual'].map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }))}
            />
            <NumberInput
              label="Marks"
              min={0.25}
              step={0.5}
              value={form.marks}
              onChange={(v) => setForm({ ...form, marks: Number(v) || 1 })}
            />
            <NumberInput
              label="Negative marks"
              min={0}
              step={0.25}
              value={form.negativeMarks}
              onChange={(v) => setForm({ ...form, negativeMarks: Number(v) || 0 })}
            />
          </Group>

          {(['image_based', 'audio_based', 'video_based'].includes(form.type) || form.mediaUrl) && (
            <Group grow>
              <TextInput
                label="Media URL"
                placeholder="https://..."
                value={form.mediaUrl}
                onChange={(e) => setForm({ ...form, mediaUrl: e.currentTarget.value })}
              />
              <Select
                label="Media type"
                clearable
                value={form.mediaType || null}
                onChange={(v) => setForm({ ...form, mediaType: (v as 'image' | 'audio' | 'video') || '' })}
                data={[
                  { value: 'image', label: 'Image' },
                  { value: 'audio', label: 'Audio' },
                  { value: 'video', label: 'Video' },
                ]}
              />
            </Group>
          )}

          {choiceTypes.includes(form.type) ? (
            <Stack gap="xs">
              <Text fw={600} size="sm">Options</Text>
              {form.options.map((option, index) => (
                <Group key={index} gap="xs" align="center">
                  <TextInput
                    style={{ flex: 1 }}
                    placeholder={`Option ${index + 1}`}
                    value={option.text}
                    onChange={(event) => {
                      const next = [...form.options];
                      next[index] = { ...next[index], text: event.currentTarget.value };
                      setForm({ ...form, options: next });
                    }}
                  />
                  <TextInput
                    style={{ flex: 1 }}
                    placeholder={`विकल्प ${index + 1} (नेपाली)`}
                    value={option.textNepali ?? ''}
                    onChange={(event) => {
                      const next = [...form.options];
                      next[index] = { ...next[index], textNepali: event.currentTarget.value };
                      setForm({ ...form, options: next });
                    }}
                  />
                  <Checkbox
                    label="Correct"
                    checked={option.isCorrect === true}
                    onChange={(event) => {
                      const next = [...form.options];
                      next[index] = { ...next[index], isCorrect: event.currentTarget.checked };
                      setForm({ ...form, options: next });
                    }}
                  />
                  <Button
                    variant="default"
                    size="xs"
                    color="red"
                    onClick={() => {
                      if (form.options.length > 1) {
                        setForm({ ...form, options: form.options.filter((_, i) => i !== index) });
                      }
                    }}
                    disabled={form.options.length <= 1}
                  >
                    Remove
                  </Button>
                </Group>
              ))}
              <Button
                variant="default"
                size="xs"
                w="fit-content"
                onClick={() => setForm({ ...form, options: [...form.options, { text: '', isCorrect: false }] })}
              >
                Add option
              </Button>
            </Stack>
          ) : (
            <Stack gap="xs">
              <TextInput
                label="Correct answer (नेपाली)"
                value={form.correctAnswerNepali}
                onChange={(event) => setForm({ ...form, correctAnswerNepali: event.currentTarget.value })}
              />
              <TextInput
                label="Correct answer"
                required
                placeholder={form.type === 'true_false' ? 'True or False' : 'Exact answer'}
                value={form.correctAnswer}
                onChange={(event) => setForm({ ...form, correctAnswer: event.currentTarget.value })}
              />
            </Stack>
          )}

          <Textarea
            label="व्याख्या (नेपाली, वैकल्पिक)"
            autosize
            minRows={2}
            value={form.explanationNepali}
            onChange={(e) => setForm({ ...form, explanationNepali: e.currentTarget.value })}
          />
          <Textarea
            label="Explanation (optional)"
            placeholder="Why this answer is correct"
            autosize
            minRows={2}
            value={form.explanation}
            onChange={(e) => setForm({ ...form, explanation: e.currentTarget.value })}
          />
        </Stack>
        <Group mt="md" justify="flex-end">
          <Button variant="default" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button
            loading={saving}
            onClick={() => void saveQuestion()}
            disabled={!form.text.trim() || !form.subject.trim() || !form.classLevel.trim()}
          >
            {editingId ? 'Save changes' : 'Create question'}
          </Button>
        </Group>
      </Modal>

      <Modal
        opened={historyQuestion !== null}
        onClose={() => setHistoryQuestion(null)}
        title={`Revision history · ${historyQuestion?.text.slice(0, 45) ?? ''}`}
        size="lg"
        centered
      >
        <Stack gap="sm">
          {historyQuestion?.revisions?.map((rev) => (
            <Card key={rev.version} withBorder padding="sm" radius="md">
              <Group justify="space-between">
                <Badge size="sm">Version {rev.version}</Badge>
                <Text size="xs" c="dimmed">{new Date(rev.editedAt).toLocaleString()}</Text>
              </Group>
              <Text size="sm" mt={4}>{rev.text}</Text>
              {rev.textNepali && <Text size="sm" c="dimmed">{rev.textNepali}</Text>}
              <Text size="xs" c="dimmed" mt={2}>Answer: {rev.correctAnswer} · Marks: {rev.marks}</Text>
              {rev.correctAnswerNepali && <Text size="xs" c="dimmed">उत्तर: {rev.correctAnswerNepali}</Text>}
            </Card>
          ))}
        </Stack>
      </Modal>
    </div>
  );
}
