import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Group, Modal, Select, SimpleGrid, Skeleton, Stack, Text, TextInput, Textarea, Title } from '@mantine/core';
import { IconArchive, IconPlus, IconTrophy, IconTrash } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import axios from 'axios';
import api from '../../lib/api';
import { useAuth } from '../../lib/useAuth';
import type { PaginatedResponse, Quiz, QuizProgrammeType } from '../../types';

const programmeLabels: Record<QuizProgrammeType, string> = {
  subject_classroom: 'Subject-wise classroom quiz',
  class_house: 'Class / House quiz',
  competition_event: 'Competition event quiz',
};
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
    if (!title.trim()) {
      notifications.show({ title: 'Quiz title required', message: 'Enter a name for this quiz.', color: 'yellow' });
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post<Quiz>('/quiz/quizzes', {
        title: title.trim(),
        description: description.trim() || undefined,
        programmeType,
        eventId,
      });
      notifications.show({ title: 'Quiz created', message: 'Your quiz workspace is ready. Configure the competition in its dedicated pages.', color: 'green' });
      setCreateOpened(false);
      setTitle('');
      setDescription('');
      navigate(`/quiz-workspace/${data._id}/dashboard`);
    } catch (error) {
      notifications.show({ title: 'Could not create quiz', message: errorMessage(error), color: 'red' });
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
          {isStaff && !archived && <Button leftSection={<IconPlus size={16}/>} onClick={() => setCreateOpened(true)}>Create quiz</Button>}
        </Group>
      </Group>

      {loading ? <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }}><Skeleton height={190}/><Skeleton height={190}/><Skeleton height={190}/></SimpleGrid>
      : quizzes.length === 0 ? <Card withBorder radius="lg" p="xl"><Stack align="center" gap="sm"><IconTrophy size={34}/><Title order={4}>No {archived ? 'archived' : 'quizzes'} yet</Title><Text c="dimmed" ta="center">Create a quiz to open its dedicated management workspace.</Text>{isStaff && !archived && <Button onClick={() => setCreateOpened(true)}>Create your first quiz</Button>}</Stack></Card>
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

      <Modal opened={createOpened} onClose={() => !saving && setCreateOpened(false)} title="Create a quiz" centered>
        <Stack gap="md">
          <Alert color="blue" title="Start with the basics">Detailed competition settings, rounds, questions and participants are configured after creation in the quiz workspace.</Alert>
          <TextInput label="Quiz title" required maxLength={140} placeholder="e.g. Inter-house General Knowledge Quiz" value={title} onChange={(event) => setTitle(event.currentTarget.value)}/>
          <Textarea label="Description" maxLength={1000} autosize minRows={3} value={description} onChange={(event) => setDescription(event.currentTarget.value)}/>
          <Select label="Quiz category" required value={programmeType} onChange={(value) => value && setProgrammeType(value as QuizProgrammeType)} data={Object.entries(programmeLabels).filter(([value]) => user?.role === 'teacher' ? value === 'subject_classroom' : true).map(([value,label]) => ({ value, label }))}/>
          <Group justify="flex-end"><Button variant="default" onClick={() => setCreateOpened(false)} disabled={saving}>Cancel</Button><Button loading={saving} onClick={() => void createQuiz()}>Create & open workspace</Button></Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
