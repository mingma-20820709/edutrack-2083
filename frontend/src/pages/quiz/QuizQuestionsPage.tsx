import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Group, Skeleton, Stack, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useParams } from 'react-router-dom';
import api from '../../lib/api';
import { markQuizWorkspaceSaved } from '../../lib/quizWorkspace';

type Question = {
  questionId: string; text: string; type?: string; category?: string; topic?: string;
  curriculumUnitTitle?: string; curriculumLessonTitle?: string; difficulty?: string;
};
type Round = {
  _id: string; name: string; order: number; status: string; format: string; questionFormat: string;
  questionCount: number; questionCategoryMode?: string; questionCategories?: string[];
  questionTopics?: string[]; questionIds?: string[]; reserveQuestionIds?: string[];
  reserveQuestions?: Question[];
};
type Quiz = {
  title: string; questionSource?: string; questions?: Question[];
  extraQuestionsPerRound?: number; plannedQuestionsPerRound?: number;
};

const splitValues = (value: string) => value.split(',').map(item => item.trim()).filter(Boolean);
const displayQuestion = (question?: Question) => question?.text || 'Question details are stored in the quiz bank';

export function QuizQuestionsPage() {
  const { quizId = '' } = useParams();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [filters, setFilters] = useState<Record<string, { categories: string; topics: string }>>({});
  const [loading, setLoading] = useState(true);
  const [busyRound, setBusyRound] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [quizResponse, roundsResponse] = await Promise.all([
        api.get<Quiz>(`/quiz/quizzes/${quizId}`),
        api.get<Round[]>(`/quiz/quizzes/${quizId}/rounds`),
      ]);
      setQuiz(quizResponse.data);
      setRounds(roundsResponse.data);
      setFilters(Object.fromEntries(roundsResponse.data.map(round => [round._id, {
        categories: (round.questionCategories || []).join(', '),
        topics: (round.questionTopics || []).join(', '),
      }])));
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      notifications.show({ title: 'Could not load question setup', message: message || 'Check quiz access and try again.', color: 'red' });
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [quizId]);

  const saveFilters = async (round: Round) => {
    const value = filters[round._id] || { categories: '', topics: '' };
    setBusyRound(round._id);
    try {
      await api.patch(`/quiz/quizzes/${quizId}/rounds/${round._id}`, {
        questionCategoryMode: splitValues(value.categories).length ? 'category_based' : 'mixed',
        questionCategories: splitValues(value.categories),
        questionTopics: splitValues(value.topics),
      });
      markQuizWorkspaceSaved(quizId);
      notifications.show({ title: 'Question filters saved', message: `${round.name} filters updated.`, color: 'green' });
      await load();
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
      notifications.show({ title: 'Could not save filters', message: Array.isArray(message) ? message.join(', ') : message || 'Review the filters.', color: 'red' });
    } finally { setBusyRound(null); }
  };

  const autoSelect = async (round: Round) => {
    setBusyRound(round._id);
    try {
      const { data } = await api.post<{ mainQuestionCount: number; reserveQuestionCount: number }>(
        `/quiz/quizzes/${quizId}/rounds/${round._id}/auto-select-questions`,
      );
      markQuizWorkspaceSaved(quizId);
      notifications.show({
        title: 'Questions allocated',
        message: `${data.mainQuestionCount} main and ${data.reserveQuestionCount} reserve questions assigned to ${round.name}.`,
        color: 'green',
      });
      await load();
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
      notifications.show({ title: 'Automatic selection failed', message: Array.isArray(message) ? message.join(', ') : message || 'Check the source bank and round filters.', color: 'red' });
    } finally { setBusyRound(null); }
  };

  if (loading) return <Stack><Skeleton height={42} /><Skeleton height={220} /><Skeleton height={220} /></Stack>;
  if (!quiz) return <Alert color="red" title="Question setup unavailable">The quiz configuration could not be loaded.</Alert>;

  const questionMap = new Map((quiz.questions || []).map(question => [String(question.questionId), question]));
  return <Stack gap="lg">
    <Group justify="space-between" align="flex-start">
      <div><Title order={2}>Question setup</Title><Text c="dimmed" mt={4}>Filter the question source for each round, then automatically allocate its main and reserve questions.</Text></div>
      <Badge variant="light">{rounds.length} rounds</Badge>
    </Group>
    <Card withBorder radius="lg" p="md">
      <Group justify="space-between">
        <div><Text fw={600}>Question source</Text><Text size="sm" c="dimmed">{(quiz.questionSource || 'academic_bank').replaceAll('_', ' ')}</Text></div>
        <div><Text fw={600}>Reserve questions per round</Text><Text size="sm" c="dimmed">{quiz.extraQuestionsPerRound ?? 2} reserve questions</Text></div>
      </Group>
      <Text size="sm" c="dimmed" mt="sm">Automatic selection uses the configured academic or GK source, quiz class/subject/topic settings, round format and filters. Questions already assigned to other rounds are excluded.</Text>
    </Card>
    {rounds.length === 0 && <Alert color="yellow" title="Configure rounds first">Save the required rounds before allocating questions.</Alert>}
    {rounds.map(round => {
      const main = (round.questionIds || []).map(id => questionMap.get(String(id))).filter(Boolean) as Question[];
      const reserves = round.reserveQuestions || (round.reserveQuestionIds || []).map(id => questionMap.get(String(id))).filter(Boolean) as Question[];
      const value = filters[round._id] || { categories: '', topics: '' };
      return <Card key={round._id} withBorder radius="lg" p="lg">
        <Stack gap="md">
          <Group justify="space-between">
            <div><Title order={4}>{round.order}. {round.name}</Title><Text size="xs" c="dimmed">{round.format.replaceAll('_', ' ')} · {round.questionFormat.replaceAll('_', ' ')}</Text></div>
            <Group gap="xs"><Badge color={main.length ? 'green' : 'gray'} variant="light">{main.length} main</Badge><Badge color={reserves.length ? 'blue' : 'gray'} variant="light">{reserves.length} reserve</Badge></Group>
          </Group>
          <TextInput label="Question categories" description="Comma-separated; leave blank to use all eligible categories." value={value.categories} onChange={event => setFilters(current => ({ ...current, [round._id]: { ...value, categories: event.currentTarget.value } }))} placeholder="Science, Geography, History" />
          <TextInput label="Topics" description="Comma-separated; leave blank to use quiz-level topics." value={value.topics} onChange={event => setFilters(current => ({ ...current, [round._id]: { ...value, topics: event.currentTarget.value } }))} placeholder="Human body, Rivers, Solar system" />
          <Group justify="flex-end">
            <Button variant="light" loading={busyRound === round._id} onClick={() => void saveFilters(round)}>Save filters</Button>
            <Button loading={busyRound === round._id} onClick={() => void autoSelect(round)} disabled={['live', 'completed', 'cancelled'].includes(round.status)}>Auto-select questions</Button>
          </Group>
          <div>
            <Text fw={600} size="sm">Main questions</Text>
            {main.length ? <Stack gap={6} mt="xs">{main.map((question, index) => <Text key={String(question.questionId)} size="sm">{index + 1}. {displayQuestion(question)}</Text>)}</Stack> : <Text size="sm" c="dimmed" mt="xs">No main questions allocated yet.</Text>}
          </div>
          <div>
            <Text fw={600} size="sm">Reserve questions</Text>
            {reserves.length ? <Stack gap={6} mt="xs">{reserves.map((question, index) => <Text key={String(question.questionId)} size="sm">{index + 1}. {displayQuestion(question)}</Text>)}</Stack> : <Text size="sm" c="dimmed" mt="xs">No reserve questions allocated yet.</Text>}
          </div>
        </Stack>
      </Card>;
    })}
  </Stack>;
}
