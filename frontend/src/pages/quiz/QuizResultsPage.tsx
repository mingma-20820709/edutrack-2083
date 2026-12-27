import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import {
  Badge,
  Button,
  Card,
  Group,
  Modal,
  Progress,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { IconArrowLeft, IconAward, IconPrinter, IconTrophy } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../../lib/api';
import { useAuth } from '../../lib/useAuth';
import type { PaginatedResponse, Quiz, QuizAttempt } from '../../types';

type QuizResultsPayload = {
  quiz: Quiz;
  leaderboard: Array<QuizAttempt & { passedCount?: number }>;
  houseStandings: Array<{ houseId: string; houseName: string; color?: string; score: number; participants: number }>;
  roundResults: Array<{
    roundId: string;
    order: number;
    name: string;
    status: string;
    qualificationMarks: number;
    participantCount: number;
    qualifiedCount: number;
    standings: Array<{ attemptId: string; participantName: string; score: number; answeredCount: number; correctCount: number; wrongCount: number; qualified: boolean; rank: number }>;
  }>;
  questionStats: Array<{
    questionId: string;
    roundId?: string | null;
    order: number;
    text: string;
    type: string;
    marks: number;
    answeredCount: number;
    correctCount: number;
    accuracyPercent: number;
    passedCount?: number;
  }>;
  summary: {
    totalParticipants: number;
    averageScore: number;
    highestScore: number;
    passCount: number;
  };
};

function errMsg(err: unknown) {
  if (!axios.isAxiosError(err)) return 'Something went wrong';
  const msg = err.response?.data?.message;
  return Array.isArray(msg) ? msg.join(', ') : typeof msg === 'string' ? msg : err.message;
}

export function QuizResultsPage() {
  const { quizId } = useParams<{ quizId?: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const inWorkspace = location.pathname.startsWith('/quiz-workspace/');

  const isStudentOrParent = user?.role === 'student' || user?.role === 'parent';
  const [results, setResults] = useState<QuizResultsPayload | null>(null);
  const [myResults, setMyResults] = useState<QuizAttempt[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [certificateEntry, setCertificateEntry] = useState<{ name: string; quizTitle: string; rank?: number; score: number; maxScore: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (quizId) {
        const { data } = await api.get<QuizResultsPayload>(`/quiz/quizzes/${quizId}/results`);
        setResults(data);
      } else if (isStudentOrParent) {
        const { data } = await api.get<QuizAttempt[]>('/quiz/my-results');
        setMyResults(data);
      } else {
        const { data } = await api.get<PaginatedResponse<Quiz>>('/quiz/quizzes', { params: { limit: 50 } });
        setQuizzes(data.data);
      }
    } catch (error) {
      notifications.show({ title: 'Could not load results', message: errMsg(error), color: 'red' });
    } finally {
      setLoading(false);
    }
  }, [quizId, isStudentOrParent]);

  const exportResultsCsv = () => {
    if (!results) return;
    const columns = ['Rank', 'Participant', 'Participant type', 'Score', 'Maximum score', 'Percentage', 'Correct', 'Wrong', 'Unanswered', 'Passed on', 'Qualification', 'Round scores'];
    const rows = results.leaderboard.map((entry) => [
      entry.rank ?? '',
      entry.participantName,
      entry.participantType,
      entry.totalScore,
      entry.maxScore,
      entry.percentage,
      entry.correctCount,
      entry.wrongCount,
      entry.unansweredCount,
      entry.passedCount ?? 0,
      entry.passed ? 'Qualified' : 'Participated',
      JSON.stringify((entry as QuizAttempt & { roundScores?: Array<{ roundName: string; score: number; qualified: boolean }> }).roundScores ?? []),
    ]);
    const csvCell = (value: unknown) => {
      const raw = String(value ?? '');
      return /[",\\n\\r]/.test(raw) ? '"' + raw.replace(/"/g, '""') + '"' : raw;
    };
    const csv = [columns, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = (results.quiz.title || 'quiz-results').replace(/[^a-z0-9-]+/gi, '-').toLowerCase() + '-results.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const printAllCertificates = () => {
    if (!results || results.leaderboard.length === 0) return;
    const popup = window.open('', '_blank');
    if (!popup) {
      notifications.show({ title: 'Popup blocked', message: 'Allow popups to print the certificate set.', color: 'yellow' });
      return;
    }
    const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character] || character);
    const certificates = results.leaderboard.map((entry) => `
      <section class="certificate">
        <div class="mark">EduTrack 2083 · Quiz & Event Management</div>
        <h1>Certificate of Achievement</h1>
        <p>This certificate is proudly presented to</p>
        <h2>${escapeHtml(entry.participantName)}</h2>
        <p>for securing <strong>Rank #${escapeHtml(entry.rank ?? '—')}</strong> with a score of
          <strong>${escapeHtml(entry.totalScore)} / ${escapeHtml(entry.maxScore)}</strong> in</p>
        <h3>${escapeHtml(results.quiz.title)}</h3>
        <p class="date">United English Boarding School · Manahari-8, Simpani</p>
      </section>`).join('');
    popup.document.write(`<!doctype html><html><head><title>${escapeHtml(results.quiz.title)} - Certificates</title>
      <style>
        @page { size: A4 landscape; margin: 18mm; }
        body { font-family: Georgia, serif; color: #172554; margin: 0; }
        .certificate { min-height: 170mm; box-sizing: border-box; border: 8px double #b08a35; padding: 24mm 18mm; text-align: center; page-break-after: always; display: flex; flex-direction: column; justify-content: center; }
        .certificate:last-child { page-break-after: auto; }
        .mark { font: 700 12px Arial, sans-serif; letter-spacing: 2px; text-transform: uppercase; color: #64748b; }
        h1 { font-size: 34px; margin: 24px 0; } h2 { font-size: 42px; color: #243b80; margin: 12px 0 20px; }
        h3 { font-size: 24px; margin: 14px 0; } p { font-size: 18px; } .date { font: 13px Arial, sans-serif; margin-top: 36px; color: #64748b; }
      </style></head><body>${certificates}</body></html>`);
    popup.document.close();
    popup.focus();
    popup.print();
  };

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  if (loading) {
    return <Text c="dimmed">Loading results…</Text>;
  }

  if (quizId && results) {
    return (
      <Stack gap="xl" className="quiz-page">
        <Group justify="space-between">
          <Group>
            <Button variant="subtle" leftSection={<IconArrowLeft size={16} />} onClick={() => navigate(inWorkspace ? `/quiz-workspace/${quizId}/dashboard` : '/quiz/results')}>
              All results
            </Button>
            <div>
              <Title order={2}>{results.quiz.title} — Results</Title>
              <Text size="sm" c="dimmed">
                {results.quiz.subject || 'General'} · {results.quiz.totalMarks} total marks · {results.summary.totalParticipants} participants
              </Text>
            </div>
          </Group>
          <Group gap="xs">
            <Button variant="light" onClick={exportResultsCsv} disabled={results.leaderboard.length === 0}>
              Export CSV
            </Button>
            <Button variant="light" leftSection={<IconPrinter size={15} />} onClick={printAllCertificates} disabled={results.leaderboard.length === 0}>
              Print certificate set
            </Button>
            <Badge size="lg" color={results.quiz.status === 'completed' ? 'teal' : 'indigo'}>
              {results.quiz.status.toUpperCase()}
            </Badge>
          </Group>
        </Group>

        <SimpleGrid cols={{ base: 2, sm: 4 }}>
          <Card withBorder radius="md" padding="md">
            <Text size="xs" c="dimmed">Participants</Text>
            <Title order={2}>{results.summary.totalParticipants}</Title>
          </Card>
          <Card withBorder radius="md" padding="md">
            <Text size="xs" c="dimmed">Highest score</Text>
            <Title order={2}>{results.summary.highestScore} / {results.quiz.totalMarks}</Title>
          </Card>
          <Card withBorder radius="md" padding="md">
            <Text size="xs" c="dimmed">Average score</Text>
            <Title order={2}>{results.summary.averageScore}</Title>
          </Card>
          <Card withBorder radius="md" padding="md">
            <Text size="xs" c="dimmed">Qualified / Passed</Text>
            <Title order={2}>{results.summary.passCount}</Title>
          </Card>
        </SimpleGrid>

        {results.houseStandings.length > 0 && (
          <Card withBorder radius="md" padding="lg">
            <Title order={4} mb="sm">House Standings</Title>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
              {results.houseStandings.map((h, idx) => (
                <Card key={h.houseId} withBorder radius="md" padding="sm">
                  <Group justify="space-between">
                    <Text fw={700}>{idx + 1}. {h.houseName}</Text>
                    <Badge color={h.color || 'indigo'}>{h.score} pts</Badge>
                  </Group>
                  <Text size="xs" c="dimmed">{h.participants} participant(s)</Text>
                </Card>
              ))}
            </SimpleGrid>
          </Card>
        )}

        {results.roundResults.length > 0 && (
          <Card withBorder radius="md" padding="lg">
            <Title order={4} mb="md">Round results & qualification</Title>
            <Stack gap="md">
              {results.roundResults.map((round) => (
                <Card key={round.roundId} withBorder radius="sm" padding="md">
                  <Group justify="space-between" mb="xs">
                    <div>
                      <Text fw={700}>Round {round.order}: {round.name}</Text>
                      <Text size="xs" c="dimmed">
                        {round.participantCount} scored · {round.qualifiedCount} qualified
                        {round.qualificationMarks > 0 ? ` · threshold ${round.qualificationMarks} marks` : ' · no qualification threshold'}
                      </Text>
                    </div>
                    <Badge variant="light">{round.status}</Badge>
                  </Group>
                  {round.standings.length > 0 ? (
                    <Table withTableBorder striped>
                      <Table.Thead>
                        <Table.Tr>
                          <Table.Th>Rank</Table.Th>
                          <Table.Th>Participant</Table.Th>
                          <Table.Th>Round score</Table.Th>
                          <Table.Th>Correct / Wrong</Table.Th>
                          <Table.Th>Qualification</Table.Th>
                        </Table.Tr>
                      </Table.Thead>
                      <Table.Tbody>
                        {round.standings.map((entry) => (
                          <Table.Tr key={entry.attemptId}>
                            <Table.Td>#{entry.rank}</Table.Td>
                            <Table.Td>{entry.participantName}</Table.Td>
                            <Table.Td>{entry.score}</Table.Td>
                            <Table.Td>{entry.correctCount} / {entry.wrongCount}</Table.Td>
                            <Table.Td>
                              <Badge color={entry.qualified ? 'green' : 'gray'} variant="light">
                                {entry.qualified ? 'Qualified' : 'Not qualified'}
                              </Badge>
                            </Table.Td>
                          </Table.Tr>
                        ))}
                      </Table.Tbody>
                    </Table>
                  ) : <Text size="sm" c="dimmed">No round answers have been recorded yet.</Text>}
                </Card>
              ))}
            </Stack>
          </Card>
        )}

        <Card withBorder radius="md" padding="lg">
          <Title order={4} mb="md">Leaderboard</Title>
          {results.leaderboard.length === 0 ? (
            <Text c="dimmed">No attempts recorded for this quiz yet.</Text>
          ) : (
            <Table striped withTableBorder>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Rank</Table.Th>
                  <Table.Th>Participant</Table.Th>
                  <Table.Th>Score</Table.Th>
                  <Table.Th>Answer breakdown</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Certificate</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {results.leaderboard.map((entry) => (
                  <Table.Tr key={entry._id}>
                    <Table.Td>
                      <Badge color={entry.rank === 1 ? 'yellow' : entry.rank === 2 ? 'gray' : entry.rank === 3 ? 'orange' : 'blue'}>
                        #{entry.rank ?? '—'}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text fw={600} size="sm">{entry.participantName}</Text>
                      <Text size="xs" c="dimmed" tt="capitalize">{entry.participantType}</Text>
                    </Table.Td>
                    <Table.Td>{entry.totalScore} / {entry.maxScore} ({entry.percentage}%)</Table.Td>
                    <Table.Td>{entry.correctCount} correct · {entry.wrongCount} wrong · {entry.passedCount ?? 0} passed on</Table.Td>
                    <Table.Td>
                      <Badge color={entry.passed ? 'green' : 'gray'} variant="light">
                        {entry.passed ? 'Qualified' : 'Participated'}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Button
                        size="xs"
                        variant="light"
                        leftSection={<IconAward size={14} />}
                        onClick={() =>
                          setCertificateEntry({
                            name: entry.participantName,
                            quizTitle: results.quiz.title,
                            rank: entry.rank,
                            score: entry.totalScore,
                            maxScore: entry.maxScore,
                          })
                        }
                      >
                        Certificate
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}
        </Card>

        <Card withBorder radius="md" padding="lg">
          <Title order={4} mb="md">Question Accuracy Analytics</Title>
          <Stack gap="sm">
            {results.questionStats.map((q) => (
              <div key={q.questionId}>
                <Group justify="space-between" mb={4}>
                  <div>
                    <Text size="sm">Q{q.order}. {q.text}</Text>
                    {q.roundId && (
                      <Text size="xs" c="dimmed">
                        {results.roundResults.find((round) => round.roundId === q.roundId)?.name || 'Competition round'}
                      </Text>
                    )}
                  </div>
                  <Text size="xs" c="dimmed">{q.correctCount}/{q.answeredCount} correct ({q.accuracyPercent}%) · {q.passedCount ?? 0} passed on</Text>
                </Group>
                <Progress value={q.accuracyPercent} color={q.accuracyPercent >= 70 ? 'teal' : q.accuracyPercent >= 40 ? 'blue' : 'red'} />
              </div>
            ))}
          </Stack>
        </Card>

        <Modal opened={certificateEntry !== null} onClose={() => setCertificateEntry(null)} title="Certificate of Achievement" size="lg" centered>
          {certificateEntry && (
            <Card withBorder padding="xl" radius="md" style={{ textAlign: 'center', borderStyle: 'double', borderWidth: 4 }}>
              <IconTrophy size={44} color="var(--mantine-color-yellow-6)" />
              <Text size="xs" tt="uppercase" fw={700} c="dimmed" mt="xs">EduTrack 2083 · Quiz & Event Management</Text>
              <Title order={2} mt="sm">Certificate of Achievement</Title>
              <Text mt="md">This is proudly presented to</Text>
              <Title order={1} c="indigo" my="xs">{certificateEntry.name}</Title>
              <Text>
                for securing <strong>Rank #{certificateEntry.rank ?? '—'}</strong> with a score of{' '}
                <strong>{certificateEntry.score} / {certificateEntry.maxScore}</strong> in
              </Text>
              <Title order={4} mt="xs">{certificateEntry.quizTitle}</Title>
              <Group justify="center" mt="xl">
                <Button leftSection={<IconPrinter size={16} />} onClick={() => window.print()}>Print certificate</Button>
              </Group>
            </Card>
          )}
        </Modal>
      </Stack>
    );
  }

  if (isStudentOrParent) {
    return (
      <Stack gap="xl" className="quiz-page">
        <div>
          <Text size="sm" c="dimmed" fw={600} mb={4}>PERFORMANCE & ACHIEVEMENTS</Text>
          <Title order={1}>{user?.role === 'parent' ? "Child's Quiz Performance" : 'My Quiz Results'}</Title>
          <Text c="dimmed" mt={6}>View quiz scores, ranks, and achievement history.</Text>
        </div>
        {myResults.length === 0 ? (
          <Card withBorder radius="md" padding="xl">
            <Text ta="center" c="dimmed">No quiz results recorded yet.</Text>
          </Card>
        ) : (
          <Card withBorder radius="md" padding="lg">
            <Table striped withTableBorder>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Quiz</Table.Th>
                  <Table.Th>Student</Table.Th>
                  <Table.Th>Score</Table.Th>
                  <Table.Th>Rank</Table.Th>
                  <Table.Th>Details</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {myResults.map((a) => {
                  const q = typeof a.quizId === 'object' ? a.quizId : null;
                  return (
                    <Table.Tr key={a._id}>
                      <Table.Td>
                        <Text fw={600} size="sm">{q?.title || 'Quiz'}</Text>
                        <Text size="xs" c="dimmed">{q?.subject || 'General'}</Text>
                      </Table.Td>
                      <Table.Td>{a.participantName}</Table.Td>
                      <Table.Td>{a.totalScore} / {a.maxScore} ({a.percentage}%)</Table.Td>
                      <Table.Td><Badge>#{a.rank ?? '—'}</Badge></Table.Td>
                      <Table.Td>
                        {q && (
                          <Button size="xs" variant="light" onClick={() => navigate(`/quiz/results/${q._id}`)}>
                            View Leaderboard
                          </Button>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </Card>
        )}
      </Stack>
    );
  }

  return (
    <Stack gap="xl" className="quiz-page">
      <div>
        <Text size="sm" c="dimmed" fw={600} mb={4}>RESULTS & REPORTS</Text>
        <Title order={1}>Quiz Results & Leaderboards</Title>
        <Text c="dimmed" mt={6}>Select a quiz to inspect standings, house totals, question accuracy, and printable certificates.</Text>
      </div>
      <Card withBorder radius="md" padding="lg">
        <Table striped withTableBorder highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Quiz</Table.Th>
              <Table.Th>Subject</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Participants</Table.Th>
              <Table.Th>Report</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {quizzes.map((q) => (
              <Table.Tr key={q._id}>
                <Table.Td><Text fw={600} size="sm">{q.title}</Text></Table.Td>
                <Table.Td>{q.subject || 'General'}</Table.Td>
                <Table.Td><Badge variant="light">{q.status}</Badge></Table.Td>
                <Table.Td>{q.attemptCount ?? 0}</Table.Td>
                <Table.Td>
                  <Button size="xs" variant="light" leftSection={<IconTrophy size={14} />} onClick={() => navigate(`/quiz/results/${q._id}`)}>
                    Open Results
                  </Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card>
    </Stack>
  );
}
