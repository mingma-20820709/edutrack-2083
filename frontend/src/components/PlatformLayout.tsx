import { AppShell, Anchor, Group, Text } from '@mantine/core';
import { IconShieldLock } from '@tabler/icons-react';
import { Link, Outlet } from 'react-router-dom';

export function PlatformLayout() {
  return (
    <AppShell header={{ height: 64 }} padding="md">
      <AppShell.Header>
        <Group h="100%" px="lg" justify="space-between">
          <Group gap="xs">
            <IconShieldLock size={22} />
            <Text fw={800}>EduTrack Platform</Text>
          </Group>
          <Group gap="lg">
            <Anchor component={Link} to="/platform" fw={600}>Overview & schools</Anchor>
            <Anchor component={Link} to="/platform/credential-requests">Credential requests</Anchor>
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
