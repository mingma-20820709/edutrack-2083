import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Container, Group, Loader, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { Link, useParams } from 'react-router-dom';
import api from '../lib/api';

interface SchoolDetail {
  school: {
    id: string; name: string; code: string; contactEmail?: string; contactPhone?: string;
    isActive: boolean; createdAt?: string; updatedAt?: string;
  };
  users: { total: number; active: number; inactive: number };
  administrator: {
    id: string; email?: string; username?: string; displayName?: string;
    phoneNumber?: string; isActive: boolean; lastLogin?: string;
  } | null;
}

export function PlatformSchoolDetailPage() {
  const { id = '' } = useParams();
  const [detail, setDetail] = useState<SchoolDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<SchoolDetail>(`/platform/schools/${id}`);
      setDetail(response.data);
    } catch {
      setError('Unable to load school details.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, [id]);

  const changeStatus = async () => {
    if (!detail) return;
    const nextStatus = !detail.school.isActive;
    const confirmed = window.confirm(nextStatus
      ? `Activate ${detail.school.name}?`
      : `Suspend ${detail.school.name}? Users at this school will not be able to sign in.`);
    if (!confirmed) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await api.patch(`/platform/schools/${id}/status`, { isActive: nextStatus });
      setMessage(`School ${nextStatus ? 'activated' : 'suspended'} successfully. The action was recorded in the platform audit log.`);
      await load();
    } catch (err: unknown) {
      const text = (err as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
      setError(Array.isArray(text) ? text.join(', ') : text || 'Could not update school status.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Container py="xl"><Group justify="center"><Loader /></Group></Container>;
  if (!detail) return <Container py="xl"><Alert color="red">{error || 'School not found.'}</Alert></Container>;

  return (
    <Container size="lg" py="lg">
      <Stack gap="lg">
        <div>
          <Text size="sm" c="dimmed" fw={600}>EDUTRACK · PLATFORM CONTROL</Text>
          <Title order={2}>{detail.school.name}</Title>
          <Text c="dimmed">School code: {detail.school.code}</Text>
          <Button component={Link} to="/platform" variant="subtle" mt="xs">Back to school directory</Button>
        </div>
        {error && <Alert color="red">{error}</Alert>}
        {message && <Alert color="green">{message}</Alert>}
        <Card withBorder radius="md">
          <Group justify="space-between">
            <div>
              <Title order={3}>School status</Title>
              <Badge mt="xs" color={detail.school.isActive ? 'green' : 'gray'}>{detail.school.isActive ? 'Active' : 'Inactive'}</Badge>
            </div>
            <Button color={detail.school.isActive ? 'red' : 'green'} variant="light" loading={saving} onClick={() => void changeStatus()}>
              {detail.school.isActive ? 'Suspend school' : 'Activate school'}
            </Button>
          </Group>
        </Card>
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          <Card withBorder><Text c="dimmed" size="sm">Total users</Text><Title order={2}>{detail.users.total}</Title></Card>
          <Card withBorder><Text c="dimmed" size="sm">Active users</Text><Title order={2}>{detail.users.active}</Title></Card>
          <Card withBorder><Text c="dimmed" size="sm">Inactive users</Text><Title order={2}>{detail.users.inactive}</Title></Card>
        </SimpleGrid>
        <Card withBorder radius="md">
          <Title order={3} mb="md">School contact</Title>
          <Text>Email: {detail.school.contactEmail || 'Not provided'}</Text>
          <Text>Phone: {detail.school.contactPhone || 'Not provided'}</Text>
          <Text size="xs" c="dimmed" mt="sm">Registered: {detail.school.createdAt ? new Date(detail.school.createdAt).toLocaleString() : '—'}</Text>
        </Card>
        <Card withBorder radius="md">
          <Title order={3} mb="md">School administrator</Title>
          {detail.administrator ? (
            <Stack gap={4}>
              <Text fw={600}>{detail.administrator.displayName || detail.administrator.username || 'Administrator'}</Text>
              <Text size="sm">{detail.administrator.email || 'No email'} · {detail.administrator.username || 'No username'}</Text>
              <Text size="sm">Phone: {detail.administrator.phoneNumber || 'Not provided'}</Text>
              <Badge color={detail.administrator.isActive ? 'green' : 'gray'} w="fit-content">{detail.administrator.isActive ? 'Active account' : 'Inactive account'}</Badge>
              <Text size="xs" c="dimmed">Last login: {detail.administrator.lastLogin ? new Date(detail.administrator.lastLogin).toLocaleString() : 'No recorded login'}</Text>
            </Stack>
          ) : <Text c="dimmed">No administrator is linked to this school.</Text>}
        </Card>
      </Stack>
    </Container>
  );
}
