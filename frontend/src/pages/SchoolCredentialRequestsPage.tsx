import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Badge, Button, Card, Container, Group, Loader, Select, Stack, Text, TextInput, Textarea, Title } from '@mantine/core';
import api from '../lib/api';

type RequestType = 'password_reset' | 'email_change' | 'username_change';
interface RequestRow {
  _id: string;
  requestType: RequestType;
  reason: string;
  proposedValue?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote?: string;
  createdAt: string;
}
const labels: Record<RequestType, string> = {
  password_reset: 'Reset my password',
  email_change: 'Change my login email',
  username_change: 'Change my username',
};

export function SchoolCredentialRequestsPage() {
  const [requestType, setRequestType] = useState<RequestType | null>('password_reset');
  const [proposedValue, setProposedValue] = useState('');
  const [reason, setReason] = useState('');
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const response = await api.get<RequestRow[]>('/school-admin/credential-requests');
      setRequests(response.data);
    } catch {
      setError('Unable to load your requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!requestType) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/school-admin/credential-requests', {
        requestType,
        reason,
        ...(requestType === 'password_reset' ? {} : { proposedValue }),
      });
      setReason('');
      setProposedValue('');
      setSuccess('Your request has been submitted to the EduTrack platform team.');
      await load();
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'Could not submit your request.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Container size="md" py="lg">
      <Stack gap="lg">
        <div>
          <Text size="sm" c="dimmed" fw={600}>SCHOOL ADMINISTRATION</Text>
          <Title order={2}>Credential change requests</Title>
          <Text c="dimmed" size="sm">Submit a request for the EduTrack platform team to review. Never enter your current or new password here.</Text>
        </div>
        <Card withBorder radius="md">
          <Title order={3} mb="md">New request</Title>
          <form onSubmit={submit}>
            <Stack gap="sm">
              <Select
                label="Request type"
                value={requestType}
                onChange={(value) => setRequestType(value as RequestType | null)}
                data={Object.entries(labels).map(([value, label]) => ({ value, label }))}
                allowDeselect={false}
                required
              />
              {requestType !== 'password_reset' && (
                <TextInput
                  label={requestType === 'email_change' ? 'Requested new email' : 'Requested new username'}
                  value={proposedValue}
                  onChange={(event) => setProposedValue(event.currentTarget.value)}
                  required
                  maxLength={254}
                />
              )}
              <Textarea
                label="Reason for request"
                placeholder="Explain why this credential change is needed."
                value={reason}
                onChange={(event) => setReason(event.currentTarget.value)}
                minRows={3}
                maxLength={1000}
                required
              />
              {error && <Alert color="red">{error}</Alert>}
              {success && <Alert color="green">{success}</Alert>}
              <Group justify="flex-end">
                <Button type="submit" loading={saving} disabled={!requestType || reason.trim().length < 10 || (requestType !== 'password_reset' && !proposedValue.trim())}>Submit request</Button>
              </Group>
            </Stack>
          </form>
        </Card>
        <Card withBorder radius="md">
          <Group justify="space-between" mb="md">
            <Title order={3}>My requests</Title>
            <Button variant="subtle" size="xs" onClick={() => void load()}>Refresh</Button>
          </Group>
          {loading ? <Loader size="sm" /> : requests.length === 0 ? <Text c="dimmed">You have not submitted any requests.</Text> : (
            <Stack gap="sm">
              {requests.map((request) => (
                <Card key={request._id} withBorder padding="sm">
                  <Group justify="space-between" align="flex-start">
                    <div>
                      <Text fw={600}>{labels[request.requestType]}</Text>
                      <Text size="sm" c="dimmed">{request.reason}</Text>
                      {request.proposedValue && <Text size="sm">Requested value: {request.proposedValue}</Text>}
                      {request.reviewNote && <Text size="sm">Review note: {request.reviewNote}</Text>}
                      <Text size="xs" c="dimmed">{new Date(request.createdAt).toLocaleString()}</Text>
                    </div>
                    <Badge color={request.status === 'approved' ? 'green' : request.status === 'rejected' ? 'red' : 'yellow'}>{request.status}</Badge>
                  </Group>
                </Card>
              ))}
            </Stack>
          )}
        </Card>
      </Stack>
    </Container>
  );
}
