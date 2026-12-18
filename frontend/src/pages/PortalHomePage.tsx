import { Button, Card, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/useAuth';
import { formatNepaliDate } from '../lib/calendarDates';

export function PortalHomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const signOut = async () => {
    try {
      await logout();
    } catch {
      notifications.show({
        title: 'Signed out on this device',
        message: 'The server could not confirm sign-out. Your local session has been cleared.',
        color: 'yellow',
      });
    } finally {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="page">
      <Card withBorder radius="md" p="xl" maw={680} mx="auto" mt="xl">
        <Text c="dimmed" size="sm" tt="capitalize">{user?.role} portal</Text>
        <Title order={2} mt="xs">Welcome to EduTrack</Title>
        <Text c="dimmed" mt="sm">
          Your account is signed in. The {user?.role} workspace is not available yet.
          Contact your school administrator if you need access to another area.
        </Text>
        <Button.Group mt="xl">
          <Button variant="light" onClick={() => navigate('/my-timetable')}>
            View timetable
          </Button>
          <Button variant="default" onClick={() => void signOut()}>
            Sign out
          </Button>
        </Button.Group>
      </Card>
    </div>
  );
}
