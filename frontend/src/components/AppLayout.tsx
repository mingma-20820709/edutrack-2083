import { useCallback, useEffect, useState } from 'react';
import {
  AppShell,
  ActionIcon,
  Menu,
  Avatar,
  Badge,
  Box,
  Burger,
  Group,
  Indicator,
  ScrollArea,
  Select,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { useDisclosure, useMediaQuery } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import {
  IconLayoutDashboard,
  IconLogout,
  IconCalendar,
  IconCalendarEvent,
  IconChalkboard,
  IconSchool,
  IconUserCog,
  IconBell,
  IconLock,
  IconCash,
  IconClipboardList,
  IconUsersGroup,
  IconClock,
  IconChevronLeft,
  IconChevronRight,
  IconClipboardCheck,
  IconChartLine,
  IconBook,
  IconPlayerPlay,
  IconShieldCheck,
  IconTrophy,
  IconChevronDown,
  IconUserCircle,
  IconSettings,
  IconSun,
  IconMoon,
} from '@tabler/icons-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/useAuth';
import api from '../lib/api';
import type { EduNotification } from '../types';

const academicRoles = ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator'];
const teachingRoles = ['teacher', 'eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach'];
const quizStaffRoles = [...academicRoles, ...teachingRoles, 'house_coordinator', 'quiz_coordinator', 'quiz_organizer'];
const allQuizRoles = [...quizStaffRoles, 'student', 'parent'];

const themeOptions = [
  { value: 'midnight', label: 'Midnight Blue' },
  { value: 'violet', label: 'Violet Pulse' },
  { value: 'emerald', label: 'Emerald Glow' },
  { value: 'sunset', label: 'Sunset Neon' },
  { value: 'ocean', label: 'Ocean Blue' },
];
type EduTheme = 'midnight' | 'violet' | 'emerald' | 'sunset' | 'ocean';

const navItems = [
  { group: 'Overview', label: 'Overview', icon: IconLayoutDashboard, path: '/dashboard', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager', 'teacher', 'eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach'] },
  { group: 'Teaching & Assessment', label: 'Question bank', icon: IconBook, path: '/assessment-questions', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'teacher'] },
  { group: 'Teaching & Assessment', label: 'Classwork & homework', icon: IconClipboardList, path: '/assignments', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'teacher'] },
  { group: 'Teaching & Assessment', label: 'Classwork activities', icon: IconClipboardList, path: '/classwork-activities', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'teacher'] },
  { group: 'Teaching & Assessment', label: 'Homework activities', icon: IconBook, path: '/homework-activities', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'teacher'] },
  { group: 'Teaching & Assessment', label: 'Project activities', icon: IconBook, path: '/project-activities', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'teacher'] },
  { group: 'My learning', label: 'My projects', icon: IconBook, path: '/my-projects', roles: ['student', 'parent'] },
  { group: 'Teaching & Assessment', label: 'Daily teaching overview', icon: IconCalendarEvent, path: '/daily-teaching', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager', 'teacher', 'eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach'] },
  { group: 'Student performance', label: 'Daily learning records', icon: IconClipboardCheck, path: '/daily-learning-records', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'teacher'] },
  { group: 'Student performance', label: 'Progress reports', icon: IconChartLine, path: '/progress-reports', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager', 'level_coordinator', 'teacher'] },
  { group: 'Student performance', label: 'Teacher follow-up dashboard', icon: IconClipboardCheck, path: '/teacher-follow-ups', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'teacher'] },
  { group: 'Student performance', label: 'Learning support analytics', icon: IconChartLine, path: '/learning-support-analytics', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager', 'level_coordinator', 'teacher'] },
  { group: 'Student performance', label: 'Intervention monitoring', icon: IconChartLine, path: '/intervention-monitoring', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager'] },
  { group: 'Student performance', label: 'Early learning-support signals', icon: IconChartLine, path: '/learning-signals', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'manager', 'level_coordinator', 'teacher'] },
  { group: 'My learning', label: 'My timetable', icon: IconCalendar, path: '/my-timetable', roles: [...teachingRoles, 'student', 'parent'] },
  { group: 'My learning', label: 'My assigned work', icon: IconBook, path: '/my-work', roles: ['student'] },
  { group: 'School operations', label: 'Attendance', icon: IconClipboardCheck, path: '/attendance', roles: ['admin', 'level_coordinator', ...academicRoles, ...teachingRoles] },
  { group: 'School operations', label: 'Monthly attendance', icon: IconChartLine, path: '/attendance/monthly', roles: ['admin', 'level_coordinator', ...academicRoles, ...teachingRoles] },
  { group: 'School operations', label: 'Audit history', icon: IconClipboardList, path: '/audit-logs', roles: ['admin', 'academic_head', 'principal'] },
  { group: 'Quiz & Events', label: 'Quiz & Event Hub', icon: IconLayoutDashboard, path: '/quiz', roles: allQuizRoles },
  { group: 'Quiz & Events', label: 'Question bank', icon: IconBook, path: '/quiz/questions', roles: [...academicRoles, 'teacher', 'eca_coordinator', 'quiz_club_coach', 'quiz_coordinator', 'quiz_organizer'] },
  { group: 'Quiz & Events', label: 'Quizzes', icon: IconPlayerPlay, path: '/quiz/manage', roles: allQuizRoles },
  { group: 'Quiz & Events', label: 'Houses & groups', icon: IconShieldCheck, path: '/houses-groups', roles: quizStaffRoles },
  { group: 'Quiz & Events', label: 'Quiz events', icon: IconCalendarEvent, path: '/events', roles: allQuizRoles },
  { group: 'Quiz & Events', label: 'Results & reports', icon: IconTrophy, path: '/quiz/results', roles: allQuizRoles },
  { group: 'Students & families', label: 'Students', icon: IconSchool, path: '/students', roles: ['admin', 'teacher', 'principal', 'academic_head'] },
  { group: 'Students & families', label: 'Parents & guardians', icon: IconUsersGroup, path: '/parents', roles: ['admin', 'teacher', 'principal', 'academic_head'] },
  { group: 'Students & families', label: 'Student roster report', icon: IconClipboardList, path: '/student-roster', roles: ['admin'] },
  { group: 'Academic Management', label: 'Academic years & sessions', icon: IconCalendar, path: '/academic-years', roles: academicRoles },
  { group: 'Academic Management', label: 'Classes & sections', icon: IconChalkboard, path: '/classes', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal'] },
  { group: 'Academic Management', label: 'Subjects, books & teachers', icon: IconClipboardList, path: '/academic-management', roles: academicRoles },
  { group: 'Academic Management', label: 'Period settings', icon: IconClock, path: '/period-settings', roles: [...academicRoles, 'manager'] },
  { group: 'Academic Management', label: 'Master timetable', icon: IconCalendar, path: '/master-timetable', roles: academicRoles },
  { group: 'School operations', label: 'Enrollments', icon: IconClipboardList, path: '/enrollments', roles: ['admin'] },
  { group: 'School operations', label: 'Fees', icon: IconCash, path: '/fees', roles: ['admin'] },
  { group: 'Account', label: 'My profile', icon: IconUserCircle, path: '/my-profile', roles: ['admin', ...academicRoles, 'manager', 'level_coordinator', ...teachingRoles, 'house_coordinator', 'quiz_coordinator', 'quiz_organizer', 'student', 'parent'] },
  { group: 'Account', label: 'Change password', icon: IconLock, path: '/change-password', roles: ['admin', ...academicRoles, 'manager', 'level_coordinator', ...teachingRoles, 'house_coordinator', 'quiz_coordinator', 'quiz_organizer', 'student', 'parent'] },
  { group: 'Account', label: 'Users', icon: IconUserCog, path: '/users', roles: ['admin'] },
];

export function AppLayout() {
  const [opened, { toggle, close }] = useDisclosure();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [colorMode, setColorMode] = useState<'dark' | 'light'>(() => window.localStorage.getItem('edutrack-mode') === 'light' ? 'light' : 'dark');
  const [theme, setTheme] = useState<EduTheme>(() => {
    const saved = window.localStorage.getItem('edutrack-theme');
    return themeOptions.some((option) => option.value === saved) ? saved as EduTheme : 'midnight';
  });
  useEffect(() => {
    document.documentElement.dataset.eduTheme = theme;
    window.localStorage.setItem('edutrack-theme', theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.eduMode = colorMode;
    document.documentElement.style.colorScheme = colorMode;
    window.localStorage.setItem('edutrack-mode', colorMode);
  }, [colorMode]);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width: 48em)', false);
  const isNarrowSidebar = sidebarCollapsed && !isMobile;
  const [notificationItems, setNotificationItems] = useState<EduNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);

  const refreshUnreadCount = useCallback(async () => {
    if (!user?._id) return;
    try {
      const { data } = await api.get<{ unreadCount: number }>('/notifications/unread-count');
      setUnreadCount(data.unreadCount);
    } catch {
      // The rest of the workspace remains usable if notifications are unavailable.
    }
  }, [user?._id]);

  const loadNotifications = useCallback(async () => {
    if (!user?._id) return;
    setNotificationLoading(true);
    try {
      const [listResponse, countResponse] = await Promise.all([
        api.get<{ data: EduNotification[] }>('/notifications', { params: { page: 1, limit: 6 } }),
        api.get<{ unreadCount: number }>('/notifications/unread-count'),
      ]);
      setNotificationItems(listResponse.data.data);
      setUnreadCount(countResponse.data.unreadCount);
    } catch {
      notifications.show({ title: 'Notifications unavailable', message: 'Please try again shortly.', color: 'yellow' });
    } finally {
      setNotificationLoading(false);
    }
  }, [user?._id]);

  const markNotificationRead = useCallback(async (item: EduNotification) => {
    if (item.readAt) return;
    try {
      const { data } = await api.patch<EduNotification>(`/notifications/${item._id}/read`);
      setNotificationItems((current) => current.map((notification) => notification._id === item._id ? data : notification));
      setUnreadCount((current) => Math.max(0, current - 1));
    } catch {
      notifications.show({ title: 'Could not update notification', message: 'Please try again.', color: 'red' });
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await api.patch('/notifications/read-all');
      const readAt = new Date().toISOString();
      setNotificationItems((current) => current.map((item) => ({ ...item, readAt: item.readAt || readAt })));
      setUnreadCount(0);
    } catch {
      notifications.show({ title: 'Could not update notifications', message: 'Please try again.', color: 'red' });
    }
  }, []);

  useEffect(() => {
    void refreshUnreadCount();
    const interval = window.setInterval(() => void refreshUnreadCount(), 60_000);
    return () => window.clearInterval(interval);
  }, [refreshUnreadCount]);

  const visibleGroups = [...new Set(navItems.map((item) => item.group))]
    .map((group) => ({
      label: group,
      items: navItems.filter((item) => item.group === group && item.roles.includes(user?.role ?? '')),
    }))
    .filter((group) => group.items.length > 0);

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
      navbar={{ width: isNarrowSidebar ? 82 : 260, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="lg"
    >
      <AppShell.Header>
        <Group h="100%" px="lg" justify="space-between">
          <Group>
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Tooltip label={isNarrowSidebar ? 'Expand sidebar' : 'Collapse sidebar'} position="bottom" disabled={isMobile}>
              <ActionIcon
                variant="subtle"
                color="indigo"
                aria-label={isNarrowSidebar ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
                visibleFrom="sm"
              >
                {isNarrowSidebar ? <IconChevronRight size={20} /> : <IconChevronLeft size={20} />}
              </ActionIcon>
            </Tooltip>
            <div className="brand-mark"><IconSchool size={22} /></div>
            <Text fw={800} size="lg">EduTrack</Text>
          </Group>
          <Group gap="sm">
            <Menu position="bottom-end" shadow="lg" width={360} withinPortal onOpen={() => void loadNotifications()}>
              <Menu.Target>
                <ActionIcon variant="subtle" size="lg" aria-label={`Notifications, ${unreadCount} unread`}>
                  <Indicator color="red" label={unreadCount > 9 ? '9+' : unreadCount} disabled={unreadCount === 0} size={16}>
                    <IconBell size={20} />
                  </Indicator>
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Label>
                  <Group justify="space-between">
                    <Text size="sm" fw={700}>Notifications</Text>
                    <Badge variant="light">{unreadCount} unread</Badge>
                  </Group>
                </Menu.Label>
                <ScrollArea h={340} type="auto">
                  {notificationLoading ? (
                    <Menu.Item disabled>Loading notifications…</Menu.Item>
                  ) : notificationItems.length ? notificationItems.map((item) => (
                    <Menu.Item key={item._id} onClick={() => void markNotificationRead(item)}>
                      <Stack gap={3}>
                        <Group justify="space-between" gap="xs">
                          <Text size="sm" fw={item.readAt ? 500 : 700}>{item.title}</Text>
                          {!item.readAt && <Badge size="xs" color="blue">New</Badge>}
                        </Group>
                        <Text size="xs" c="dimmed" lineClamp={2}>{item.message}</Text>
                        <Text size="xs" c="dimmed">{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</Text>
                      </Stack>
                    </Menu.Item>
                  )) : (
                    <Menu.Item disabled>No notifications yet.</Menu.Item>
                  )}
                </ScrollArea>
                <Menu.Divider />
                <Menu.Item disabled={unreadCount === 0} onClick={() => void markAllNotificationsRead()}>
                  Mark all as read
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
            <Select
              aria-label="Choose color theme"
              title="Choose color theme"
              size="xs"
              w={142}
              value={theme}
              onChange={(value) => { if (value) setTheme(value as EduTheme); }}
              data={themeOptions}
              allowDeselect={false}
              className="theme-switcher"
            />
            <ActionIcon variant="subtle" aria-label={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setColorMode((mode) => mode === 'dark' ? 'light' : 'dark')}>
              {colorMode === 'dark' ? <IconSun size={19} /> : <IconMoon size={19} />}
            </ActionIcon>
            <Menu position="bottom-end" shadow="lg" width={230} withinPortal>
              <Menu.Target>
                <UnstyledButton className="header-profile-trigger" aria-label="Open profile and account menu">
                  <Group gap={8} wrap="nowrap">
                    <Avatar radius="xl" color="blue">{(user?.username || user?.email || 'U').slice(0, 2).toUpperCase()}</Avatar>
                    <Box visibleFrom="sm" style={{ textAlign: 'left', minWidth: 0 }}>
                      <Text size="sm" fw={700} truncate>{user?.username || user?.email || 'My account'}</Text>
                      <Text size="xs" c="dimmed" tt="capitalize">{user?.role?.replaceAll('_', ' ')}</Text>
                    </Box>
                    <IconChevronDown size={16} />
                  </Group>
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Label>My account</Menu.Label>
                <Menu.Item leftSection={<IconUserCircle size={16} />} onClick={() => navigate('/my-profile')}>My profile</Menu.Item>
                {(user?.role === 'student' || user?.role === 'parent') && <Menu.Item leftSection={<IconSchool size={16} />} onClick={() => navigate('/portal')}>My portal</Menu.Item>}
                <Menu.Item leftSection={<IconSettings size={16} />} onClick={() => navigate('/change-password')}>Account settings</Menu.Item>
                {user?.role === 'admin' && <Menu.Item leftSection={<IconUserCircle size={16} />} onClick={() => navigate('/users')}>User management</Menu.Item>}
                <Menu.Divider />
                <Menu.Item color="red" leftSection={<IconLogout size={16} />} onClick={handleLogout}>Sign out</Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p={isNarrowSidebar ? 'xs' : 'md'} className={`sidebar-shell${isNarrowSidebar ? ' sidebar-collapsed' : ''}`}>
        <Box className="sidebar-navigation">
          <Box className="sidebar-dropdown-list">
            {visibleGroups.map((group) => {
              const groupIsActive = group.items.some((item) =>
                item.path === '/quiz' ? location.pathname === '/quiz' : location.pathname.startsWith(item.path)
              );
              return (
                <Menu key={group.label} position="bottom-start" width={isNarrowSidebar ? 230 : 244} shadow="xl" withinPortal={false} offset={6}>
                  <Menu.Target>
                    <UnstyledButton
                      className={`sidebar-dropdown-trigger${groupIsActive ? ' is-active' : ''}`}
                      aria-label={`Open ${group.label} menu`}
                      title={group.label}
                    >
                      <Group justify="space-between" gap="xs" wrap="nowrap">
                        <Text size="sm" fw={650} truncate>{isNarrowSidebar ? group.label.slice(0, 1) : group.label}</Text>
                        <IconChevronDown size={15} className="sidebar-dropdown-chevron" />
                      </Group>
                    </UnstyledButton>
                  </Menu.Target>
                  <Menu.Dropdown className="sidebar-dropdown-panel">
                    <Menu.Label>{group.label}</Menu.Label>
                    {group.items.map((item) => (
                      <Menu.Item
                        key={item.path}
                        leftSection={<item.icon size={18} stroke={1.8} />}
                        className="sidebar-dropdown-item"
                        data-active={item.path === '/quiz' ? location.pathname === '/quiz' : location.pathname.startsWith(item.path) || undefined}
                        onClick={() => { navigate(item.path); close(); }}
                      >
                        {item.label}
                      </Menu.Item>
                    ))}
                  </Menu.Dropdown>
                </Menu>
              );
            })}
          </Box>
        </Box>

        <Box className={`sidebar-profile${isNarrowSidebar ? ' sidebar-profile-collapsed' : ''}`}>
          <Group gap={isNarrowSidebar ? 0 : 'sm'} style={{ flexDirection: isNarrowSidebar ? 'column' : 'row' }}>
            <Avatar radius="xl" color="blue" size={isNarrowSidebar ? 'sm' : 'md'}>
              {(user?.username || user?.email || 'U').slice(0, 2).toUpperCase()}
            </Avatar>
            {!isNarrowSidebar && (
              <Box style={{ flex: 1, minWidth: 0 }}>
                <Text fw={700} size="sm" truncate>{user?.username || user?.email}</Text>
                <Badge size="xs" variant="light" tt="capitalize">{user?.role?.replaceAll('_', ' ')}</Badge>
              </Box>
            )}
            <Tooltip label="Log out" position="right" disabled={!isNarrowSidebar}>
              <UnstyledButton className="icon-button" aria-label="Log out" onClick={handleLogout}>
                <IconLogout size={18} />
              </UnstyledButton>
            </Tooltip>
          </Group>
        </Box>
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
