import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Badge, Button, Card, Container, Group, Loader, Pagination,
  SegmentedControl, Stack, Text, TextInput, Textarea, Title,
} from '@mantine/core';
import { IconBookCheck, IconRefresh, IconSearch } from '@tabler/icons-react';
import api from '../lib/api';

type ReviewStatus = 'pending' | 'approved' | 'rejected';
interface SharedAcademicQuestion {
  _id: string;
  text: string;
  textNepali?: string;
  type: string;
  options?: Array<{ text: string; textNepali?: string; isCorrect?: boolean }>;
  correctAnswer: string;
  correctAnswerNepali?: string;
  explanation?: string;
  explanationNepali?: string;
  subject: string;
  classLevel: string;
  topic?: string;
  category?: string;
  difficulty: string;
  language?: string;
  marks: number;
  status: ReviewStatus;
  reviewNote?: string;
  createdAt: string;
  submittedBy?: { displayName?: string; username?: string } | null;
  sourceSchoolId?: { name?: string; code?: string } | null;
}
interface SharedLibraryResponse {
  data: SharedAcademicQuestion[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

const statusColors: Record<ReviewStatus, string> = {
  pending: 'yellow',
  approved: 'green',
  rejected: 'red',
};

export function PlatformSharedAcademicReviewPage() {
  const [status, setStatus] = useState<ReviewStatus>('pending');
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [items, setItems] = useState<SharedAcademicQuestion[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const load = useCallback(async (targetPage = 1) => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<SharedLibraryResponse>('/quiz/questions/shared-library', {
        params: { approvalStatus: status, search: submittedSearch || undefined, page: targetPage, limit: 10 },
      });
      setItems(response.data.data);
      setPage(response.data.pagination.page);
      setTotalPages(Math.max(response.data.pagination.totalPages, 1));
      setTotal(response.data.pagination.total);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'Could not load shared academic submissions.');
    } finally {
      setLoading(false);
    }
  }, [status, submittedSearch]);

  useEffect(() => { void load(1); }, [load]);

  const review = async (item: SharedAcademicQuestion, approved: boolean) => {
    setBusyId(item._id);
    setError('');
    try {
      await api.patch(`/quiz/questions/shared-library/${item._id}/review`, {
        isApproved: approved,
        rejectionReason: approved ? undefined : (notes[item._id] || 'Please revise and resubmit.'),
      });
      await load(page);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'The review decision could not be saved.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <Container size="xl" py="lg">
      <Stack gap="lg">
        <Group justify="space-between" align="flex-start">
          <div>
            <Text size="sm" c="dimmed" fw={600}>EDUTRACK · QUESTION QUALITY CONTROL</Text>
            <Title order={2}>Shared academic question review</Title>
            <Text size="sm" c="dimmed" mt={6}>
              Review school-submitted questions before they become available in the cross-school shared library.
            </Text>
          </div>
          <Button variant="light" leftSection={<IconRefresh size={16} />} onClick={() => void load(1)} loading={loading}>
            Refresh
          </Button>
        </Group>

        <Card withBorder radius="md" padding="md">
          <Group justify="space-between" align="center">
            <SegmentedControl
              value={status}
              onChange={(value) => { setStatus(value as ReviewStatus); setPage(1); }}
              data={[
                { label: 'Pending review', value: 'pending' },
                { label: 'Approved', value: 'approved' },
                { label: 'Rejected', value: 'rejected' },
              ]}
            />
            <Badge size="lg" variant="light" color={statusColors[status]}>{total} submissions</Badge>
          </Group>
          <Group mt="md" align="flex-end">
            <TextInput
              style={{ flex: 1 }}
              label="Search submissions"
              placeholder="Search English or Nepali text, subject, category..."
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  setPage(1);
                  setSubmittedSearch(search.trim());
                }
              }}
            />
            <Button variant="light" onClick={() => { setPage(1); setSubmittedSearch(search.trim()); }}>Search</Button>
          </Group>
        </Card>

        {error && <Alert color="red" title="Review request failed">{error}</Alert>}
        {loading ? <Group justify="center" py="xl"><Loader /></Group> :
          items.length === 0 ? (
            <Card withBorder radius="md" padding="xl">
              <Stack align="center" gap="xs">
                <IconBookCheck size={32} />
                <Text fw={600}>No {status} submissions</Text>
                <Text size="sm" c="dimmed">There are no shared academic questions in this review queue.</Text>
              </Stack>
            </Card>
          ) : (
            <Stack gap="md">
              {items.map((item) => (
                <Card key={item._id} withBorder radius="md" padding="lg">
                  <Stack gap="sm">
                    <Group justify="space-between" align="flex-start">
                      <div>
                        <Group gap="xs">
                          <Badge color={statusColors[item.status]} variant="light">{item.status}</Badge>
                          <Badge variant="outline">{item.type.replaceAll('_', ' ')}</Badge>
                          <Badge variant="outline">{item.difficulty}</Badge>
                        </Group>
                        <Text fw={700} mt="sm">{item.subject} · {item.classLevel}{item.topic ? ` · ${item.topic}` : ''}</Text>
                        <Text size="xs" c="dimmed">
                          Source: {item.sourceSchoolId?.name || 'School'}{item.sourceSchoolId?.code ? ` (${item.sourceSchoolId.code})` : ''}
                          {' · '}Submitted by {item.submittedBy?.displayName || item.submittedBy?.username || 'School user'}
                          {' · '}{new Date(item.createdAt).toLocaleString()}
                        </Text>
                      </div>
                      <Text size="xs" c="dimmed">{item.category || 'Uncategorized'} · {item.marks} mark(s)</Text>
                    </Group>

                    <div>
                      <Text fw={600}>{item.text}</Text>
                      {item.textNepali && <Text c="dimmed">{item.textNepali}</Text>}
                    </div>

                    {item.options && item.options.length > 0 && (
                      <Stack gap={6}>
                        {item.options.map((option, index) => (
                          <Card key={index} padding="xs" radius="sm" withBorder
                            style={{ borderColor: option.isCorrect ? 'var(--mantine-color-green-5)' : undefined }}>
                            <Text size="sm" fw={option.isCorrect ? 700 : 400}>
                              {String.fromCharCode(65 + index)}. {option.text}
                              {option.isCorrect ? ' ✓' : ''}
                            </Text>
                            {option.textNepali && <Text size="sm" c="dimmed">{option.textNepali}</Text>}
                          </Card>
                        ))}
                      </Stack>
                    )}

                    <div>
                      <Text size="sm"><b>Correct answer:</b> {item.correctAnswer}</Text>
                      {item.correctAnswerNepali && <Text size="sm" c="dimmed">सही उत्तर: {item.correctAnswerNepali}</Text>}
                      {item.explanation && <Text size="sm" mt={4}><b>Explanation:</b> {item.explanation}</Text>}
                      {item.explanationNepali && <Text size="sm" c="dimmed">व्याख्या: {item.explanationNepali}</Text>}
                    </div>

                    {item.reviewNote && <Alert color="red" variant="light" title="Previous review note">{item.reviewNote}</Alert>}
                    {status === 'pending' && (
                      <>
                        <Textarea
                          label="Review note (required when rejecting)"
                          placeholder="Explain what needs correction before resubmission..."
                          value={notes[item._id] || ''}
                          onChange={(event) => setNotes((current) => ({ ...current, [item._id]: event.currentTarget.value }))}
                          maxLength={300}
                          minRows={2}
                        />
                        <Group justify="flex-end">
                          <Button color="red" variant="light" loading={busyId === item._id} disabled={!!busyId}
                            disabled={!!busyId || !(notes[item._id] || '').trim()} onClick={() => void review(item, false)}>Reject with note</Button>
                          <Button color="green" loading={busyId === item._id} disabled={!!busyId}
                            onClick={() => void review(item, true)}>Approve for shared library</Button>
                        </Group>
                      </>
                    )}
                  </Stack>
                </Card>
              ))}
              {totalPages > 1 && <Pagination value={page} onChange={(value) => void load(value)} total={totalPages} mx="auto" />}
            </Stack>
          )}
      </Stack>
    </Container>
  );
}
