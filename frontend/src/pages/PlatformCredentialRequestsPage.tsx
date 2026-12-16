import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Container, Group, Loader, Stack, Text, Textarea, Title } from '@mantine/core';
import api from '../lib/api';

interface CredentialRequest {
  id: string;
  schoolName: string;
  schoolCode: string;
  requester: { name?: string; email?: string; username?: string } | null;
  requestType: 'password_reset' | 'email_change' | 'username_change';
  reason: string;
  proposedValue?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewNote?: string;
}
const requestLabels = {
  password_reset: 'Password reset',
  email_change: 'Email change',
  username_change: 'Username change',
};

export function PlatformCredentialRequestsPage() {
  const [requests, setRequests] = useState<CredentialRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [note, setNote] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [resetUrl, setResetUrl] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<CredentialRequest[]>('/platform/credential-requests');
      setRequests(response.data);
    } catch {
      setError('Unable to load credential requests.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, []);

  const review = async (request: CredentialRequest, decision: 'approve' | 'reject') => {
    setBusyId(request.id);
    setError('');
    setResetUrl('');
    try {
      const response = await api.patch<{ message: string; resetUrl?: string }>(
        `/platform/credential-requests/${request.id}/${decision}`,
        { reviewNote: note[request.id] || undefined },
      );
      if (response.data.resetUrl) setResetUrl(response.data.resetUrl);
      await load();
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'The request could not be processed.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <Container size="lg" py="lg">
      <Stack gap="lg">
        <div>
          <Text size="sm" c="dimmed" fw={600}>EDUTRACK · PLATFORM CONTROL</Text>
          <Title order={2}>Credential requests</Title>
          <Text size="sm" c="dimmed">Review school administrator requests. Every decision is recorded with the reviewer and timestamp.</Text>
        </div>
        {error && <Alert color="red" title="Request failed">{error}</Alert>}
        {resetUrl && (
          <Alert color="green" title="One-time password reset link issued">
            <Text size="sm">Share this link securely with the school administrator. It expires after 30 minutes and can be used once.</Text>
            <Text size="sm" style={{ overflowWrap: 'anywhere' }}>{resetUrl}</Text>
            <Button size="xs" mt="sm" variant="light" onClick={() => void navigator.clipboard.writeText(resetUrl)}>Copy reset link</Button>
          </Alert>
        )}
        <Card withBorder radius="md">
          <Group justify="space-between" mb="md">
            <Title order={3}>Requests</Title>
            <Button variant="subtle" size="xs" onClick={() => void load()}>Refresh</Button>
          </Group>
          {loading ? <Loader size="sm" /> : requests.length === 0 ? <Text c="dimmed">No credential requests have been submitted.</Text> : (
            <Stack gap="md">
              {requests.map((request) => (
                <Card key={request.id} withBorder padding="md">
                  <Group justify="space-between" align="flex-start">
                    <div>
                      <Text fw={700}>{request.schoolName} ({request.schoolCode})</Text>
                      <Text size="sm">{requestLabels[request.requestType]} · {request.requester?.name || request.requester?.username || 'School administrator'}</Text>
                      <Text size="xs" c="dimmed">{request.requester?.email || request.requester?.username || ''} · {new Date(request.createdAt).toLocaleString()}</Text>
                    </div>
                    <Badge color={request.status === 'approved' ? 'green' : request.status === 'rejected' ? 'red' : 'yellow'}>{request.status}</Badge>
                  </Group>
                  <Text size="sm" mt="sm">{request.reason}</Text>
                  {request.proposedValue && <Text size="sm" fw={600}>Proposed value: {request.proposedValue}</Text>}
                  {request.reviewNote && <Text size="sm" c="dimmed">Review note: {request.reviewNote}</Text>}
                  {request.status === 'pending' && (
                    <Stack gap="xs" mt="md">
                      <Textarea
                        placeholder="Optional review note"
                        value={note[request.id] || ''}
                        onChange={(event) => setNote((current) => ({ ...current, [request.id]: event.currentTarget.value }))}
                        maxLength={1000}
                        minRows={2}
                      />
                      <Group justify="flex-end">
                        <Button color="red" variant="light" size="sm" loading={busyId === request.id} disabled={!!busyId} onClick={() => void review(request, 'reject')}>Reject</Button>
                        <Button size="sm" loading={busyId === request.id} disabled={!!busyId} onClick={() => void review(request, 'approve')}>Approve</Button>
                      </Group>
                    </Stack>
                  )}
                </Card>
              ))}
            </Stack>
          )}
        </Card>
      </Stack>
    </Container>
  );
}
