import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, Group, Modal, Pagination, Select, Stack, Table, Text, Textarea, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconFlag, IconRefresh } from '@tabler/icons-react';
import api from '../lib/api';

type GkReport = {
  _id: string;
  questionId: { _id: string; text: string; textNepali?: string; sourceName?: string; sourceUrl?: string } | string;
  schoolId?: { name?: string; code?: string } | string;
  reporterId?: { displayName?: string; email?: string; role?: string } | string;
  reason: string;
  details: string;
  status: 'open' | 'under_review' | 'resolved' | 'rejected' | 'duplicate';
  reviewNotes?: string;
  createdAt: string;
};
type PageResult = { items: GkReport[]; total: number; page: number; limit: number; pages: number };
const statusColor: Record<GkReport['status'], string> = {
  open: 'orange', under_review: 'blue', resolved: 'green', rejected: 'red', duplicate: 'gray',
};
const reasonLabel: Record<string, string> = {
  incorrect_fact: 'Incorrect fact', incorrect_answer: 'Incorrect answer', translation_issue: 'Translation issue',
  outdated_information: 'Outdated information', source_issue: 'Source issue', media_issue: 'Media issue', other: 'Other',
};

export function PlatformGkReportsPage() {
  const [result, setResult] = useState<PageResult>({ items: [], total: 0, page: 1, limit: 25, pages: 1 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string | null>('open');
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<GkReport | null>(null);
  const [nextStatus, setNextStatus] = useState<GkReport['status']>('under_review');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (targetPage = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get<PageResult>('/gk/question-reports', {
        params: { page: targetPage, limit: 25, status: status || undefined },
      });
      setResult(data);
      setPage(data.page);
    } catch {
      notifications.show({ title: 'Could not load GK correction reports', message: 'Please refresh and try again.', color: 'red' });
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => { void load(1); }, [load]);

  const openReview = (report: GkReport) => {
    setSelected(report);
    setNextStatus(report.status === 'open' ? 'under_review' : 'resolved');
    setNotes(report.reviewNotes || '');
  };

  const saveReview = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await api.patch(`/gk/question-reports/${selected._id}/review`, { status: nextStatus, reviewNotes: notes.trim() || undefined });
      notifications.show({ title: 'GK report updated', message: 'The report review status has been saved.', color: 'green' });
      setSelected(null);
      await load(page);
    } catch (error: unknown) {
      const response = error as { response?: { data?: { message?: string | string[] } } };
      const message = response.response?.data?.message;
      notifications.show({ title: 'Could not update report', message: Array.isArray(message) ? message.join(', ') : message || 'Please try again.', color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">Independent GK · Quality Control</Text>
          <Title order={2}>School correction reports</Title>
          <Text c="dimmed" mt={6}>Review factual, answer, translation, source, and media issues reported by schools. Reports never grant schools permission to edit canonical GK content.</Text>
        </div>
        <Button variant="light" leftSection={<IconRefresh size={16} />} loading={loading} onClick={() => void load(page)}>Refresh</Button>
      </div>
      <Group mb="md" justify="space-between">
        <Card withBorder radius="md" p="md"><Text size="xs" c="dimmed">Matching reports</Text><Title order={3}>{result.total}</Title></Card>
        <Select label="Report status" value={status} onChange={setStatus} clearable data={[
          { value: 'open', label: 'Open' }, { value: 'under_review', label: 'Under review' },
          { value: 'resolved', label: 'Resolved' }, { value: 'rejected', label: 'Rejected' }, { value: 'duplicate', label: 'Duplicate' },
        ]} />
      </Group>
      <Card withBorder radius="lg" p="lg">
        <Group mb="md"><IconFlag size={19} /><Text fw={700}>Incoming school reports</Text></Group>
        <Table.ScrollContainer minWidth={900}>
          <Table striped highlightOnHover>
            <Table.Thead><Table.Tr><Table.Th>Question / issue</Table.Th><Table.Th>School</Table.Th><Table.Th>Reporter</Table.Th><Table.Th>Submitted</Table.Th><Table.Th>Status</Table.Th><Table.Th>Action</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {result.items.map((report) => {
                const question = typeof report.questionId === 'object' ? report.questionId : null;
                const school = typeof report.schoolId === 'object' ? report.schoolId : null;
                const reporter = typeof report.reporterId === 'object' ? report.reporterId : null;
                return <Table.Tr key={report._id}>
                  <Table.Td>
                    <Text fw={600} lineClamp={2}>{question?.text || 'Question reference unavailable'}</Text>
                    {question?.textNepali && <Text size="xs" c="dimmed" lang="ne">{question.textNepali}</Text>}
                    <Badge mt={4} variant="light">{reasonLabel[report.reason] || report.reason}</Badge>
                    <Text size="sm" mt={4}>{report.details}</Text>
                  </Table.Td>
                  <Table.Td><Text size="sm">{school?.name || '—'}</Text><Text size="xs" c="dimmed">{school?.code || ''}</Text></Table.Td>
                  <Table.Td><Text size="sm">{reporter?.displayName || reporter?.email || '—'}</Text><Text size="xs" c="dimmed">{reporter?.role || ''}</Text></Table.Td>
                  <Table.Td><Text size="sm">{new Date(report.createdAt).toLocaleString()}</Text></Table.Td>
                  <Table.Td><Badge color={statusColor[report.status]}>{report.status.replaceAll('_', ' ')}</Badge></Table.Td>
                  <Table.Td><Button size="xs" variant="light" onClick={() => openReview(report)}>Review</Button></Table.Td>
                </Table.Tr>;
              })}
              {!result.items.length && <Table.Tr><Table.Td colSpan={6}><Text ta="center" c="dimmed" py="lg">{loading ? 'Loading reports…' : 'No reports match this filter.'}</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        {result.pages > 1 && <Group justify="center" mt="md"><Pagination value={page} onChange={(value) => void load(value)} total={result.pages} /></Group>}
      </Card>
      <Modal opened={Boolean(selected)} onClose={() => setSelected(null)} title="Review GK correction report" size="lg">
        {selected && <Stack>
          <Text fw={600}>{typeof selected.questionId === 'object' ? selected.questionId.text : 'Question reference unavailable'}</Text>
          <Text size="sm" c="dimmed">{reasonLabel[selected.reason] || selected.reason}</Text>
          <Text>{selected.details}</Text>
          <Select label="Decision / status" value={nextStatus} onChange={(value) => setNextStatus((value || 'under_review') as GkReport['status'])} data={[
            { value: 'under_review', label: 'Under review' }, { value: 'resolved', label: 'Resolved' },
            { value: 'rejected', label: 'Rejected' }, { value: 'duplicate', label: 'Duplicate' },
          ]} />
          <Textarea label="Internal review notes" minRows={3} maxLength={2000} value={notes} onChange={(event) => setNotes(event.currentTarget.value)} placeholder="Record what was checked or what follow-up is needed." />
          <Text size="xs" c="dimmed">This action updates the report only. Edit and re-verify the canonical GK question separately if a correction is needed.</Text>
          <Group justify="flex-end"><Button variant="default" onClick={() => setSelected(null)}>Cancel</Button><Button loading={saving} onClick={() => void saveReview()}>Save review</Button></Group>
        </Stack>}
      </Modal>
    </div>
  );
}
