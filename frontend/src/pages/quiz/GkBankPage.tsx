import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Badge, Button, Card, Checkbox, Group, Modal, MultiSelect, Pagination,
  Select, SimpleGrid, Stack, Table, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { IconPlus, IconSearch, IconTrash, IconEdit, IconBook, IconFlag } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../../lib/api';
import { useAuth } from '../../lib/useAuth';

type GkCategory = { _id: string; name: string; nameNepali?: string; slug: string; parentId?: string | null; knowledgeScope?: 'NEPAL' | 'WORLD' | 'IQ' };
type GkOption = { text: string; textNepali?: string; isCorrect: boolean; knowledgeRecordId?: string | { _id: string; title: string; titleNepali?: string; sources?: Array<{ name: string; url?: string }> } };
type GkQuestion = {
  _id: string; text: string; textNepali?: string; type: string; options: GkOption[];
  correctAnswer: string; correctAnswerNepali?: string; explanation?: string; explanationNepali?: string; questionFormat?: 'TEXT' | 'IMAGE'; presentationType?: string; mediaUrl?: string; mediaType?: string;
  categoryId: GkCategory | string; subcategoryId?: GkCategory | string; topicId?: GkCategory | string; subtopicId?: GkCategory | string; sourceName?: string; sourceUrl?: string; sourcePublishedAt?: string; validFrom?: string; validUntil?: string; verificationStatus?: string; compatibleRoundFormats?: string[];
  difficulty: 'easy' | 'medium' | 'hard'; language: 'english' | 'nepali' | 'bilingual';
  status: 'draft' | 'pending' | 'approved' | 'rejected'; createdBy?: { _id: string; displayName?: string; username?: string };
};
type PageResponse<T> = { data: T[]; pagination: { total: number; page: number; limit: number; totalPages: number } };

const emptyForm = {
  text: '', textNepali: '', type: 'mcq', questionFormat: 'TEXT', presentationType: 'text', mediaUrl: '', mediaType: '', correctAnswer: '', correctAnswerNepali: '',
  explanation: '', explanationNepali: '', categoryId: '', subcategoryId: '', subtopicId: '', sourceName: '', sourceUrl: '', sourcePublishedAt: '', validFrom: '', validUntil: '', verificationStatus: 'unverified', compatibleRoundFormats: [] as string[],
  difficulty: 'medium' as 'easy' | 'medium' | 'hard',
  language: 'bilingual' as 'english' | 'nepali' | 'bilingual',
  options: [
    { text: '', textNepali: '', isCorrect: false },
    { text: '', textNepali: '', isCorrect: false },
    { text: '', textNepali: '', isCorrect: false },
    { text: '', textNepali: '', isCorrect: false },
  ] as GkOption[],
};

export function GkBankPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'platform_admin';
  const [categories, setCategories] = useState<GkCategory[]>([]);
  const [scopeFilter, setScopeFilter] = useState<'NEPAL' | 'WORLD' | 'IQ' | null>(null);
  const [questions, setQuestions] = useState<GkQuestion[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [topicFilter, setTopicFilter] = useState<string | null>(null);
  const [subtopicFilter, setSubtopicFilter] = useState<string | null>(null);
  const [difficultyFilter, setDifficultyFilter] = useState<string | null>(null);
  const [questionFormatFilter, setQuestionFormatFilter] = useState<'TEXT' | 'IMAGE' | null>(null);
  const [verificationFilter, setVerificationFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [opened, setOpened] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [reportOpened, setReportOpened] = useState(false);
  const [reportQuestion, setReportQuestion] = useState<GkQuestion | null>(null);
  const [reportReason, setReportReason] = useState('incorrect_fact');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSaving, setReportSaving] = useState(false);
  const [linkedNotesOpened, setLinkedNotesOpened] = useState(false);
  const [linkedNotesLoading, setLinkedNotesLoading] = useState(false);
  const [linkedQuestionText, setLinkedQuestionText] = useState('');
  const [linkedNotes, setLinkedNotes] = useState<Array<{ _id: string; title: string; titleNepali?: string; summary?: string; summaryNepali?: string }>>([]);

  const parents = useMemo(() => categories.filter((item) => !item.parentId && (!scopeFilter || item.knowledgeScope === scopeFilter)), [categories, scopeFilter]);
  const children = useMemo(() => categories.filter((item) => item.parentId === form.categoryId), [categories, form.categoryId]);
  const subtopics = useMemo(() => categories.filter((item) => item.parentId === form.subcategoryId), [categories, form.subcategoryId]);
  const filterTopics = useMemo(() => categories.filter((item) => item.parentId === categoryFilter), [categories, categoryFilter]);
  const filterSubtopics = useMemo(() => categories.filter((item) => item.parentId === topicFilter), [categories, topicFilter]);

  const loadCategories = useCallback(async () => {
    try {
      const { data } = await api.get<GkCategory[]>('/gk/categories');
      setCategories(data);
    } catch {
      notifications.show({ title: 'Could not load GK categories', message: 'Please refresh and try again.', color: 'red' });
    }
  }, []);

  const loadQuestions = useCallback(async (nextPage = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get<PageResponse<GkQuestion>>('/gk/questions', {
        params: { page: nextPage, limit: 15, search: search.trim() || undefined, knowledgeScope: scopeFilter || undefined, categoryId: categoryFilter || undefined, subcategoryId: topicFilter || undefined, topicId: subtopicFilter || undefined, difficulty: difficultyFilter || undefined, questionFormat: questionFormatFilter || undefined, verificationStatus: verificationFilter || undefined },
      });
      setQuestions(data.data);
      setPage(data.pagination.page);
      setTotalPages(Math.max(data.pagination.totalPages, 1));
      setTotal(data.pagination.total);
    } catch {
      notifications.show({ title: 'Could not load GK questions', message: 'Please refresh and try again.', color: 'red' });
    } finally {
      setLoading(false);
    }
  }, [search, scopeFilter, categoryFilter, topicFilter, subtopicFilter, difficultyFilter, questionFormatFilter, verificationFilter]);

  useEffect(() => { void loadCategories(); }, [loadCategories]);
  useEffect(() => { void loadQuestions(1); }, [loadQuestions]);

  const openNew = () => {
    setEditingId(null);
    setForm({ ...emptyForm, categoryId: parents[0]?._id || '' });
    setOpened(true);
  };

  const openEdit = (question: GkQuestion) => {
    const categoryId = typeof question.categoryId === 'string' ? question.categoryId : question.categoryId._id;
    const subcategoryId = question.subcategoryId
      ? (typeof question.subcategoryId === 'string' ? question.subcategoryId : question.subcategoryId._id)
      : '';
    const topicRef = question.topicId ?? question.subtopicId;
    const subtopicId = topicRef
      ? (typeof topicRef === 'string' ? topicRef : topicRef._id)
      : '';
    const category = categories.find((item) => item._id === categoryId);
    setScopeFilter(category?.knowledgeScope ?? null);
    setEditingId(question._id);
    setForm({
      ...emptyForm,
      text: question.text,
      textNepali: question.textNepali || '',
      type: question.type,
      questionFormat: question.questionFormat || (question.presentationType && question.presentationType !== 'text' ? 'IMAGE' : 'TEXT'), presentationType: question.presentationType || 'text', mediaUrl: question.mediaUrl || '', mediaType: question.mediaType || '',
      correctAnswer: question.correctAnswer,
      correctAnswerNepali: question.correctAnswerNepali || '',
      explanation: question.explanation || '',
      explanationNepali: question.explanationNepali || '',
      categoryId,
      subcategoryId,
      subtopicId,
      sourceName: question.sourceName || '',
      sourceUrl: question.sourceUrl || '',
      sourcePublishedAt: question.sourcePublishedAt?.slice(0, 10) || '',
      validFrom: question.validFrom?.slice(0, 10) || '',
      validUntil: question.validUntil?.slice(0, 10) || '',
      verificationStatus: question.verificationStatus || 'unverified',
      compatibleRoundFormats: question.compatibleRoundFormats || [],
      difficulty: question.difficulty,
      language: question.language,
      options: question.options?.length ? question.options.map((option) => ({ ...option, knowledgeRecordId: option.knowledgeRecordId && typeof option.knowledgeRecordId !== 'string' ? option.knowledgeRecordId._id : option.knowledgeRecordId })) : emptyForm.options.map((option) => ({ ...option })),
    });
    setOpened(true);
  };

  const save = async () => {
    if (!form.text.trim() || !form.categoryId || !form.correctAnswer.trim()) {
      notifications.show({ title: 'Required information missing', message: 'Enter the question, category and correct answer.', color: 'yellow' });
      return;
    }
    const choice = ['mcq', 'multiple_choice', 'true_false'].includes(form.type);
    const options = choice ? form.options.filter((option) => option.text.trim()) : [];
    if (choice && (!options.length || !options.some((option) => option.isCorrect))) {
      notifications.show({ title: 'Check answer options', message: 'Add options and mark at least one correct answer.', color: 'yellow' });
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      verificationStatus: undefined,
      options,
      questionFormat: form.questionFormat, mediaUrl: form.mediaUrl || undefined,
      mediaType: form.mediaType || undefined,
      subcategoryId: form.subcategoryId || undefined,
      topicId: form.subtopicId || undefined,
      sourcePublishedAt: form.sourcePublishedAt || undefined,
      validFrom: form.validFrom || undefined,
      validUntil: form.validUntil || undefined,
      sourceName: form.sourceName || undefined,
      sourceUrl: form.sourceUrl || undefined,
      status: 'draft',
    };
    try {
      if (editingId) await api.patch(`/gk/questions/${editingId}`, payload);
      else await api.post('/gk/questions', payload);
      notifications.show({ title: editingId ? 'GK question updated' : 'GK question saved', message: 'The independent GK bank has been updated.', color: 'green' });
      setOpened(false);
      setEditingId(null);
      await loadQuestions(editingId ? page : 1);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({ title: 'Could not save GK question', message: Array.isArray(message) ? message.join(', ') : message || 'Please check the form.', color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const verifyQuestion = async (question: GkQuestion) => {
    try {
      await api.patch(`/gk/questions/${question._id}`, { verificationStatus: 'verified' });
      notifications.show({ title: 'Question verified', message: 'The saved question is now eligible for publication review.', color: 'teal' });
      await loadQuestions(page);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({ title: 'Verification failed', message: Array.isArray(message) ? message.join(', ') : message || 'Check the question source and saved content.', color: 'red' });
    }
  };

  const review = async (question: GkQuestion, status: 'approved' | 'rejected') => {
    try {
      await api.patch(`/gk/questions/${question._id}/review`, { status });
      notifications.show({ title: status === 'approved' ? 'GK question approved' : 'GK question rejected', message: 'Review status updated.', color: status === 'approved' ? 'green' : 'orange' });
      await loadQuestions(page);
    } catch {
      notifications.show({ title: 'Review failed', message: 'Could not update this GK question.', color: 'red' });
    }
  };

  const remove = async (question: GkQuestion) => {
    if (!window.confirm(`Delete this GK question?\n\n${question.text.slice(0, 100)}`)) return;
    try {
      await api.delete(`/gk/questions/${question._id}`);
      notifications.show({ title: 'GK question deleted', message: 'The question was removed.', color: 'green' });
      await loadQuestions(page);
    } catch {
      notifications.show({ title: 'Could not delete question', message: 'You may not have permission to delete this question.', color: 'red' });
    }
  };

  const openLinkedNotes = async (question: GkQuestion) => {
    setLinkedQuestionText(question.text);
    setLinkedNotesOpened(true);
    setLinkedNotesLoading(true);
    setLinkedNotes([]);
    try {
      const response = await api.get<{ items: Array<{ _id: string; title: string; titleNepali?: string; summary?: string; summaryNepali?: string }> }>('/gk/notes', {
        params: { questionId: question._id, page: 1, limit: 100 },
      });
      setLinkedNotes(response.data.items || []);
    } catch {
      notifications.show({ title: 'Linked notes unavailable', message: 'Could not retrieve GK Notes for this question.', color: 'red' });
    } finally {
      setLinkedNotesLoading(false);
    }
  };

  const submitQuestionReport = async () => {
    if (!reportQuestion || !reportDetails.trim()) {
      notifications.show({ title: 'Please describe the issue', message: 'Add enough detail for the GK team to investigate.', color: 'yellow' });
      return;
    }
    setReportSaving(true);
    try {
      await api.post('/gk/question-reports', {
        questionId: reportQuestion._id,
        reason: reportReason,
        details: reportDetails.trim(),
      });
      notifications.show({ title: 'Correction report submitted', message: 'The Platform Admin team can now review this question.', color: 'green' });
      setReportOpened(false);
      setReportQuestion(null);
      setReportDetails('');
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({ title: 'Could not submit report', message: Array.isArray(message) ? message.join(', ') : message || 'Please try again.', color: 'red' });
    } finally {
      setReportSaving(false);
    }
  };

  const categoryName = (value: GkCategory | string | undefined) => {
    if (!value) return '—';
    if (typeof value !== 'string') return value.name;
    return categories.find((item) => item._id === value)?.name || '—';
  };

  return (
    <div className="page quiz-page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">Quiz & Event Management</Text>
          <Title order={2}>Independent GK Bank</Title>
          <Text c="dimmed" mt={6}>{canManage ? 'Manage the canonical, platform-owned General Knowledge bank. Academic questions remain in the separate Academic Question Bank.' : 'Browse published Nepal and World General Knowledge questions for school learning and competitions. Global content is maintained centrally by Platform Admin.'}</Text>
        </div>
        {canManage && <Button leftSection={<IconPlus size={18} />} onClick={openNew}>Add GK question</Button>}
      </div>

      <SimpleGrid cols={{ base: 1, sm: 3 }} mb="lg">
        <Card withBorder radius="lg"><Text size="xs" c="dimmed">Independent GK questions</Text><Title order={2}>{total}</Title></Card>
        <Card withBorder radius="lg"><Text size="xs" c="dimmed">GK categories</Text><Title order={2}>{parents.length}</Title></Card>
        <Card withBorder radius="lg"><Text size="xs" c="dimmed">Subcategories</Text><Title order={2}>{categories.length - parents.length}</Title></Card>
      </SimpleGrid>

      <Card withBorder radius="lg" p="lg">
        <Group justify="space-between" mb="md">
          <Group><IconBook size={20} /><Text fw={700}>GK question library</Text></Group>
          <Text size="sm" c="dimmed">{total} questions</Text>
        </Group>
        <Group align="end" mb="md" grow>
          <Select label="Question format" placeholder="Text and image" clearable value={questionFormatFilter} onChange={(value) => setQuestionFormatFilter((value as 'TEXT' | 'IMAGE' | null) || null)} data={[{ value: 'TEXT', label: 'Text-based' }, { value: 'IMAGE', label: 'Image-based' }]} />
          <TextInput label="Search" placeholder="Search English or Nepali question..." leftSection={<IconSearch size={16} />} value={search} onChange={(event) => setSearch(event.currentTarget.value)} onKeyDown={(event) => { if (event.key === 'Enter') void loadQuestions(1); }} />
          <Select label="GK scope" placeholder="All scopes" clearable value={scopeFilter} onChange={(value) => { setScopeFilter((value as 'NEPAL' | 'WORLD' | 'IQ' | null) || null); setCategoryFilter(null); setTopicFilter(null); setSubtopicFilter(null); }} data={[{ value: 'NEPAL', label: 'Nepal GK / नेपाली सामान्य ज्ञान' }, { value: 'WORLD', label: 'World GK / विश्व सामान्य ज्ञान' }, { value: 'IQ', label: 'IQ & Reasoning / बौद्धिक क्षमता' }]} />
          <Select label="Category" placeholder="All categories" clearable value={categoryFilter} onChange={(value) => { setCategoryFilter(value); setTopicFilter(null); setSubtopicFilter(null); }} data={parents.map((item) => ({ value: item._id, label: item.name }))} />
          <Select label="Subcategory" placeholder="All subcategories" clearable disabled={!categoryFilter} value={topicFilter} onChange={(value) => { setTopicFilter(value); setSubtopicFilter(null); }} data={filterTopics.map((item) => ({ value: item._id, label: item.name }))} />
          <Select label="Topic" placeholder="All topics" clearable disabled={!topicFilter} value={subtopicFilter} onChange={setSubtopicFilter} data={filterSubtopics.map((item) => ({ value: item._id, label: item.name }))} />
          <Select label="Difficulty" placeholder="All levels" clearable value={difficultyFilter} onChange={setDifficultyFilter} data={['easy', 'medium', 'hard'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} />
          {canManage && <Select label="Verification" placeholder="All verification states" clearable value={verificationFilter} onChange={setVerificationFilter} data={[{ value: 'verified', label: 'Verified' }, { value: 'unverified', label: 'Unverified' }, { value: 'needs_review', label: 'Needs review' }]} />}
          <Button variant="light" onClick={() => void loadQuestions(1)}>Apply</Button>
        </Group>
        <Table.ScrollContainer minWidth={760}>
          <Table striped highlightOnHover>
            <Table.Thead><Table.Tr><Table.Th>Question</Table.Th><Table.Th>Category</Table.Th><Table.Th>Difficulty</Table.Th><Table.Th>Language</Table.Th><Table.Th>{canManage ? 'Review status' : 'Availability'}</Table.Th>{(canManage || user?.role !== 'platform_admin') && <Table.Th>Actions</Table.Th>}</Table.Tr></Table.Thead>
            <Table.Tbody>
              {questions.map((question) => (
                <Table.Tr key={question._id}>
                  <Table.Td><Text fw={600} lineClamp={2}>{question.text}</Text>{question.textNepali && <Text size="xs" c="dimmed" lineClamp={1}>{question.textNepali}</Text>}{question.sourceName && <Text size="xs" c="dimmed">Source: {question.sourceName}</Text>}{question.sourceUrl && <Text size="xs" component="a" href={question.sourceUrl} target="_blank" rel="noopener noreferrer">Open source reference</Text>}{question.presentationType && question.presentationType !== 'text' && <Badge size="xs" variant="light">Presentation: {question.presentationType}</Badge>}{question.mediaUrl && <Stack gap={4} mt={6}><Text size="xs" fw={600}>Question media · {question.mediaType || question.presentationType || 'attachment'}</Text>{question.mediaType === 'image' || question.presentationType === 'image' ? <a href={question.mediaUrl} target="_blank" rel="noopener noreferrer" aria-label="Open full-size question image"><img src={question.mediaUrl} alt="Independent GK question media" loading="lazy" style={{ display: 'block', maxWidth: '100%', maxHeight: 180, objectFit: 'contain', borderRadius: 8 }} /></a> : question.mediaType === 'audio' || question.presentationType === 'audio' ? <audio controls preload="none" src={question.mediaUrl} style={{ maxWidth: '100%' }}>Your browser does not support audio playback.</audio> : question.mediaType === 'video' || question.presentationType === 'video' || question.mediaType === 'animation' || question.presentationType === 'animation' ? <video controls preload="none" src={question.mediaUrl} style={{ display: 'block', maxWidth: '100%', maxHeight: 180, borderRadius: 8 }}>Your browser does not support video playback.</video> : <Text size="xs" component="a" href={question.mediaUrl} target="_blank" rel="noopener noreferrer">Open attached {question.mediaType || question.presentationType || 'media'}</Text>}</Stack>}{question.options?.some((option) => option.knowledgeRecordId && typeof option.knowledgeRecordId !== 'string') && <Stack gap={2} mt={4}>{question.options.map((option, index) => option.knowledgeRecordId && typeof option.knowledgeRecordId !== 'string' ? <Text key={index} size="xs" c="dimmed">{option.isCorrect ? 'Correct fact' : 'Distractor fact'}: {option.knowledgeRecordId.title}</Text> : null)}</Stack>}</Table.Td>
                  <Table.Td><Text size="sm">{categoryName(question.categoryId)}{question.subcategoryId ? ` / ${categoryName(question.subcategoryId)}` : ''}{(question.topicId || question.subtopicId) ? ` / ${categoryName(question.topicId || question.subtopicId!)}` : ''}</Text></Table.Td>
                  <Table.Td><Badge variant="light" color={question.difficulty === 'hard' ? 'red' : question.difficulty === 'easy' ? 'teal' : 'blue'}>{question.difficulty}</Badge></Table.Td>
                  <Table.Td>{question.language}</Table.Td>
                  <Table.Td>{canManage ? <Stack gap={4}><Badge color={question.status === 'approved' ? 'green' : question.status === 'rejected' ? 'red' : 'yellow'}>{question.status}</Badge><Badge variant="outline" color={question.verificationStatus === 'verified' ? 'teal' : 'gray'}>{question.verificationStatus || 'unverified'}</Badge></Stack> : <Badge color="green">Published</Badge>}</Table.Td>
                  {canManage && <Table.Td><Group gap={6} wrap="nowrap"><Button size="xs" variant="default" onClick={() => void openLinkedNotes(question)}>Notes</Button>{['pending', 'draft'].includes(question.status) && question.verificationStatus !== 'verified' && <Button size="xs" color="teal" variant="light" onClick={() => void verifyQuestion(question)}>Verify</Button>}{['pending', 'draft'].includes(question.status) && question.verificationStatus === 'verified' && <Button size="xs" color="green" variant="light" onClick={() => void review(question, 'approved')}>Approve</Button>}{question.status !== 'rejected' && <Button size="xs" color="orange" variant="subtle" onClick={() => void review(question, 'rejected')}>Reject</Button>}<Button size="xs" variant="subtle" leftSection={<IconEdit size={14} />} onClick={() => openEdit(question)}>Edit</Button><Button size="xs" color="red" variant="subtle" leftSection={<IconTrash size={14} />} onClick={() => void remove(question)}>Delete</Button></Group></Table.Td>}
                  {!canManage && <Table.Td><Group gap={5}><Button size="xs" variant="default" onClick={() => void openLinkedNotes(question)}>Notes</Button><Button size="xs" variant="light" color="orange" leftSection={<IconFlag size={14} />} onClick={() => { setReportQuestion(question); setReportReason('incorrect_fact'); setReportDetails(''); setReportOpened(true); }}>Report issue</Button></Group></Table.Td>}
                </Table.Tr>
              ))}
              {!questions.length && <Table.Tr><Table.Td colSpan={canManage ? 6 : 6}><Text ta="center" c="dimmed" py="lg">{loading ? 'Loading questions…' : 'No independent GK questions found.'}</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        {totalPages > 1 && <Group justify="center" mt="md"><Pagination value={page} onChange={(value) => void loadQuestions(value)} total={totalPages} /></Group>}
      </Card>

      <Modal opened={opened} onClose={() => setOpened(false)} title={editingId ? 'Edit GK question' : 'Add independent GK question'} size="xl">
        <Stack>
          <Text size="sm" c="dimmed">This question is owned by the Independent GK Bank. Academic Question Bank questions will be selectable later without copying them.</Text>
          <Textarea label="Question (English)" required minRows={2} value={form.text} onChange={(event) => setForm((old) => ({ ...old, text: event.currentTarget.value }))} />
          <Textarea label="Question (Nepali)" minRows={2} value={form.textNepali} onChange={(event) => setForm((old) => ({ ...old, textNepali: event.currentTarget.value }))} />
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <Select label="Category" required value={form.categoryId || null} onChange={(value) => setForm((old) => ({ ...old, categoryId: value || '', subcategoryId: '' }))} data={parents.map((item) => ({ value: item._id, label: item.name }))} />
            <Select label="Subcategory" clearable value={form.subcategoryId || null} onChange={(value) => setForm((old) => ({ ...old, subcategoryId: value || '', subtopicId: '' }))} data={children.map((item) => ({ value: item._id, label: item.name }))} />
            <Select label="Topic" clearable disabled={!form.subcategoryId} value={form.subtopicId || null} onChange={(value) => setForm((old) => ({ ...old, subtopicId: value || '' }))} data={subtopics.map((item) => ({ value: item._id, label: item.name }))} />
            <Select label="Question type" value={form.type} onChange={(value) => setForm((old) => ({ ...old, type: value || 'mcq' }))} data={[{ value: 'mcq', label: 'Single correct MCQ' }, { value: 'multiple_choice', label: 'Multiple correct' }, { value: 'true_false', label: 'True / False' }, { value: 'short_answer', label: 'Direct answer' }, { value: 'image_based', label: 'Image-based' }, { value: 'audio_based', label: 'Audio-based' }]} />
            <Select label="Question format" value={form.questionFormat} onChange={(value) => setForm((old) => { const questionFormat = (value || 'TEXT') as 'TEXT' | 'IMAGE'; return { ...old, questionFormat, presentationType: questionFormat === 'IMAGE' ? 'image' : 'text', mediaType: questionFormat === 'IMAGE' ? 'image' : '' }; })} data={[{ value: 'TEXT', label: 'Text-based' }, { value: 'IMAGE', label: 'Image / visual-based' }]} />
            <Select label="Presentation type" value={form.presentationType} onChange={(value) => setForm((old) => { const presentationType = value || 'text'; const mediaType = presentationType === 'text' ? '' : ['image', 'symbol', 'diagram', 'map', 'equation'].includes(presentationType) ? 'image' : presentationType; const questionFormat = presentationType === 'text' || ['audio', 'video', 'document', 'animation'].includes(presentationType) ? 'TEXT' : 'IMAGE'; return { ...old, presentationType, questionFormat, mediaType }; })} data={['text', 'image', 'audio', 'video', 'symbol', 'diagram', 'map', 'document', 'animation', 'equation'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} />
            {(form.questionFormat === 'IMAGE' || form.presentationType !== 'text') && <TextInput type="url" label="Media URL" placeholder="https://your-managed-media-url/asset" value={form.mediaUrl} onChange={(event) => setForm((old) => ({ ...old, mediaUrl: event.currentTarget.value }))} />}
            {(form.questionFormat === 'IMAGE' || form.presentationType !== 'text') && <Select label="Media asset type" value={form.mediaType || null} onChange={(value) => setForm((old) => ({ ...old, mediaType: value || '' }))} data={['image', 'audio', 'video', 'document', 'animation'].map((value) => ({ value, label: value }))} />}
            <Select label="Difficulty" value={form.difficulty} onChange={(value) => setForm((old) => ({ ...old, difficulty: (value || 'medium') as typeof old.difficulty }))} data={['easy', 'medium', 'hard'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} />
            <Select label="Language" value={form.language} onChange={(value) => setForm((old) => ({ ...old, language: (value || 'bilingual') as typeof old.language }))} data={[{ value: 'english', label: 'English' }, { value: 'nepali', label: 'Nepali' }, { value: 'bilingual', label: 'Bilingual' }]} />
          </SimpleGrid>
          {['mcq', 'multiple_choice', 'true_false'].includes(form.type) && (
            <Stack gap="xs">
              <Text fw={600}>Answer options</Text>
              {form.options.map((option, index) => (
                <Card key={index} withBorder p="sm">
                  <Group align="center" wrap="nowrap">
                    <Checkbox checked={option.isCorrect} onChange={(event) => setForm((old) => ({ ...old, options: old.options.map((item, i) => ({ ...item, isCorrect: form.type === 'multiple_choice' ? (i === index ? event.currentTarget.checked : item.isCorrect) : i === index ? event.currentTarget.checked : false })) }))} label="Correct" />
                    <TextInput style={{ flex: 1 }} placeholder={`Option ${index + 1} (English)`} value={option.text} onChange={(event) => setForm((old) => ({ ...old, options: old.options.map((item, i) => i === index ? { ...item, text: event.currentTarget.value } : item) }))} />
                    <TextInput style={{ flex: 1 }} placeholder="Nepali option" value={option.textNepali || ''} onChange={(event) => setForm((old) => ({ ...old, options: old.options.map((item, i) => i === index ? { ...item, textNepali: event.currentTarget.value } : item) }))} />
                  </Group>
                </Card>
              ))}
            </Stack>
          )}
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <Textarea label="Correct answer (English)" required value={form.correctAnswer} onChange={(event) => setForm((old) => ({ ...old, correctAnswer: event.currentTarget.value }))} />
            <Textarea label="Correct answer (Nepali)" value={form.correctAnswerNepali} onChange={(event) => setForm((old) => ({ ...old, correctAnswerNepali: event.currentTarget.value }))} />
            <Textarea label="Explanation (English)" value={form.explanation} onChange={(event) => setForm((old) => ({ ...old, explanation: event.currentTarget.value }))} />
            <Textarea label="Explanation (Nepali)" value={form.explanationNepali} onChange={(event) => setForm((old) => ({ ...old, explanationNepali: event.currentTarget.value }))} />
          </SimpleGrid>
          <Card withBorder radius="md" p="md" bg="var(--mantine-color-body)">
            <Group justify="space-between" mb="xs">
              <Text fw={700}>Live question preview</Text>
              <Badge variant="light">{form.language}</Badge>
            </Group>
            <Stack gap="xs">
              <Text fw={600}>{form.text.trim() || 'Your English question will appear here.'}</Text>
              {form.textNepali.trim() && <Text lang="ne" c="dimmed">{form.textNepali}</Text>}
              {['mcq', 'multiple_choice', 'true_false'].includes(form.type) && form.options.filter((option) => option.text.trim() || option.textNepali?.trim()).map((option, index) => (
                <Group key={index} gap="xs" wrap="nowrap">
                  <Badge variant="outline" color={option.isCorrect ? 'teal' : 'gray'}>{String.fromCharCode(65 + index)}</Badge>
                  <Stack gap={0}>
                    {option.text.trim() && <Text size="sm">{option.text}</Text>}
                    {option.textNepali?.trim() && <Text size="sm" lang="ne" c="dimmed">{option.textNepali}</Text>}
                  </Stack>
                </Group>
              ))}
              <Text size="sm"><Text span fw={600}>Answer: </Text>{form.correctAnswer || 'Not entered'}{form.correctAnswerNepali.trim() ? ` / ${form.correctAnswerNepali}` : ''}</Text>
              {(form.explanation.trim() || form.explanationNepali.trim()) && <Text size="sm" c="dimmed">{[form.explanation, form.explanationNepali].filter(Boolean).join(' / ')}</Text>}
              {(form.questionFormat === 'IMAGE' || form.presentationType !== 'text') && <Stack gap={4}><Badge variant="light" color="blue">Presentation: {form.presentationType}{form.mediaUrl ? ' · media URL entered' : ' · media URL required'}</Badge>{form.mediaUrl && form.mediaType === 'image' && <img src={form.mediaUrl} alt="Question media preview" loading="lazy" style={{ display: 'block', maxWidth: '100%', maxHeight: 220, objectFit: 'contain', borderRadius: 8 }} />}{form.mediaUrl && form.mediaType === 'audio' && <audio controls preload="none" src={form.mediaUrl} style={{ maxWidth: '100%' }}>Your browser does not support audio playback.</audio>}{form.mediaUrl && form.mediaType === 'video' && <video controls preload="none" src={form.mediaUrl} style={{ maxWidth: '100%', maxHeight: 220, borderRadius: 8 }}>Your browser does not support video playback.</video>}</Stack>}
            </Stack>
          </Card>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput label="Source / reference name" value={form.sourceName} onChange={(event) => setForm((old) => ({ ...old, sourceName: event.currentTarget.value }))} placeholder="e.g. Nepal Tourism Board" />
            <TextInput label="Source URL" value={form.sourceUrl} onChange={(event) => setForm((old) => ({ ...old, sourceUrl: event.currentTarget.value }))} placeholder="https://..." />
            <TextInput type="date" label="Source publication date" value={form.sourcePublishedAt} onChange={(event) => setForm((old) => ({ ...old, sourcePublishedAt: event.currentTarget.value }))} />
            <TextInput type="date" label="Valid from" value={form.validFrom} onChange={(event) => setForm((old) => ({ ...old, validFrom: event.currentTarget.value }))} />
            <TextInput type="date" label="Valid until (current affairs expiry)" value={form.validUntil} onChange={(event) => setForm((old) => ({ ...old, validUntil: event.currentTarget.value }))} />
            <Text size="xs" c="dimmed">New or edited questions return to review. Verify the saved question separately before approving publication.</Text>
            <MultiSelect label="Compatible round formats" placeholder="Choose formats (leave empty for any format)" searchable clearable value={form.compatibleRoundFormats} onChange={(value) => setForm((old) => ({ ...old, compatibleRoundFormats: value }))} data={['standard_qa', 'direct_answer', 'mcq', 'written', 'true_false', 'fill_blank', 'one_word', 'matching', 'buzzer', 'early_buzzer', 'rapid_fire', 'fastest_finger', 'picture', 'audio', 'video', 'riddle', 'sequence', 'logical_reasoning', 'team_consensus', 'general_knowledge', 'current_affairs', 'geography', 'history', 'science', 'technology', 'sports', 'literature_language', 'culture_heritage', 'local_knowledge'].map((value) => ({ value, label: value.replaceAll('_', ' ') }))} />
          </SimpleGrid>
          <Group justify="flex-end"><Button variant="default" onClick={() => setOpened(false)}>Cancel</Button><Button loading={saving} onClick={() => void save()}>{editingId ? 'Save changes' : 'Save GK question'}</Button></Group>
        </Stack>
      </Modal>

      <Modal opened={linkedNotesOpened} onClose={() => setLinkedNotesOpened(false)} title="GK Notes linked to question" size="lg">
        <Stack gap="sm">
          <Text size="sm" fw={600}>{linkedQuestionText}</Text>
          {linkedNotesLoading ? <Text size="sm" c="dimmed">Loading linked notes…</Text> : linkedNotes.length ? linkedNotes.map((note) => (
            <Card key={note._id} withBorder radius="md" p="sm">
              <Text fw={600}>{note.title}</Text>
              {note.titleNepali && <Text size="sm" c="dimmed">{note.titleNepali}</Text>}
              {note.summary && <Text size="sm" mt={5}>{note.summary}</Text>}
              {note.summaryNepali && <Text size="sm" c="dimmed">{note.summaryNepali}</Text>}
            </Card>
          )) : <Text size="sm" c="dimmed">No published GK Notes currently reference this question.</Text>}
        </Stack>
      </Modal>

      <Modal opened={reportOpened} onClose={() => setReportOpened(false)} title="Report a GK question issue" size="lg">
        <Stack>
          <Text size="sm" c="dimmed">Your school can flag a possible factual, answer, translation, or source issue. This does not edit the shared question bank; Platform Admin reviews every report.</Text>
          {reportQuestion && <Card withBorder radius="md" p="sm"><Text fw={600}>{reportQuestion.text}</Text>{reportQuestion.textNepali && <Text size="sm" lang="ne" c="dimmed">{reportQuestion.textNepali}</Text>}</Card>}
          <Select label="Issue type" value={reportReason} onChange={(value) => setReportReason(value || 'other')} data={[
            { value: 'incorrect_fact', label: 'Fact appears incorrect' },
            { value: 'incorrect_answer', label: 'Correct answer or options are wrong' },
            { value: 'translation_issue', label: 'Nepali / English translation issue' },
            { value: 'outdated_information', label: 'Information is outdated' },
            { value: 'source_issue', label: 'Source or reference issue' },
            { value: 'media_issue', label: 'Image, audio, or video issue' },
            { value: 'other', label: 'Other' },
          ]} />
          <Textarea label="Describe the issue" required minRows={4} maxLength={2000} value={reportDetails} onChange={(event) => setReportDetails(event.currentTarget.value)} placeholder="Explain what seems wrong and, if possible, provide a reliable correction or source." />
          <Group justify="flex-end"><Button variant="default" onClick={() => setReportOpened(false)}>Cancel</Button><Button loading={reportSaving} onClick={() => void submitQuestionReport()}>Submit report</Button></Group>
        </Stack>
      </Modal>
    </div>
  );
}
