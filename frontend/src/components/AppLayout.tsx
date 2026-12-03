import {
  AppShell,
  Avatar,
  Badge,
  Box,
  Burger,
  Group,
  NavLink,
  Text,
  UnstyledButton,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import {
  IconLayoutDashboard,
  IconLogout,
  IconCalendar,
  IconChalkboard,
  IconSchool,
  IconUserCog,
  IconBell,
  IconLock,
  IconCash,
  IconClipboardList,
  IconUsersGroup,
} from '@tabler/icons-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/useAuth';

const navItems = [
  { label: 'Overview', icon: IconLayoutDashboard, path: '/dashboard', roles: ['admin', 'teacher'] },
  { label: 'Students', icon: IconSchool, path: '/students', roles: ['admin', 'teacher'] },
  { label: 'Student roster report', icon: IconClipboardList, path: '/student-roster', roles: ['admin', 'teacher'] },
  { label: 'Parents & guardians', icon: IconUsersGroup, path: '/parents', roles: ['admin', 'teacher'] },
  { label: 'Academic years', icon: IconCalendar, path: '/academic-years', roles: ['admin', 'teacher'] },
  { label: 'Classes', icon: IconChalkboard, path: '/classes', roles: ['admin', 'teacher'] },
  { label: 'Enrollments', icon: IconClipboardList, path: '/enrollments', roles: ['admin', 'teacher'] },
  { label: 'Fees', icon: IconCash, path: '/fees', roles: ['admin', 'teacher'] },
  { label: 'Change password', icon: IconLock, path: '/change-password', roles: ['admin', 'teacher', 'student', 'parent'] },
  { label: 'Users', icon: IconUserCog, path: '/users', roles: ['admin'] },
];

export function AppLayout() {
  const [opened, { toggle, close }] = useDisclosure();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const visibleItems = navItems.filter((item) =>
    item.roles.includes(user?.role ?? ''),
  );

  const handleLogout = async () => {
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
    <AppShell
      header={{ height: 72 }}
      navbar={{ width: 260, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="lg"
    >
      <AppShell.Header>
        <Group h="100%" px="lg" justify="space-between">
          <Group>
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <div className="brand-mark"><IconSchool size={22} /></div>
            <Text fw={800} size="lg">EduTrack</Text>
          </Group>
          <Group gap="sm">
            <UnstyledButton className="icon-button" aria-label="Notifications">
              <IconBell size={20} />
            </UnstyledButton>
            <Avatar radius="xl" color="blue">
              {(user?.username || user?.email || 'U').slice(0, 2).toUpperCase()}
            </Avatar>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md">
        <Box mb="md" px="xs">
          <Text size="xs" tt="uppercase" fw={700} c="dimmed">Workspace</Text>
        </Box>
        {visibleItems.map((item) => (
          <NavLink
            key={item.path}
            active={location.pathname.startsWith(item.path)}
            label={item.label}
            leftSection={<item.icon size={19} stroke={1.8} />}
            className="sidebar-link"
            onClick={() => {
              navigate(item.path);
              close();
            }}
          />
        ))}

        <Box className="sidebar-profile">
          <Group gap="sm">
            <Avatar radius="xl" color="blue" size="md">
              {(user?.username || user?.email || 'U').slice(0, 2).toUpperCase()}
            </Avatar>
            <Box style={{ flex: 1, minWidth: 0 }}>
              <Text fw={700} size="sm" truncate>{user?.username || user?.email}</Text>
              <Badge size="xs" variant="light" tt="capitalize">{user?.role}</Badge>
            </Box>
            <UnstyledButton className="icon-button" aria-label="Log out" onClick={handleLogout}>
              <IconLogout size={18} />
            </UnstyledButton>
          </Group>
        </Box>
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
