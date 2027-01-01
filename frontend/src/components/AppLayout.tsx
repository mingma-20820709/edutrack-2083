import { useEffect, useState } from 'react';
import {
  AppShell,
  Accordion,
  ActionIcon,
  Menu,
  Popover,
  Avatar,
  Badge,
  Breadcrumbs,
  Anchor,
  Box,
  Group,
  Stack,
  Text,
  TextInput,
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
  IconUsers,
  IconUserCog,
  IconBell,
  IconSearch,
  IconLock,
  IconCash,
  IconClipboardList,
  IconUsersGroup,
  IconClock,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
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
  IconWorld,
} from '@tabler/icons-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/useAuth';

const academicRoles = ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator'];
const teachingRoles = ['teacher', 'eca_coordinator', 'quiz_club_coach', 'dance_coach', 'sports_coach'];
const quizStaffRoles = [...academicRoles, ...teachingRoles, 'house_coordinator', 'quiz_coordinator', 'quiz_organizer'];

const navItems = [
  { group: 'Overview', label: 'Overview', icon: IconLayoutDashboard, path: '/dashboard', roles: ['admin', 'teacher', 'principal', 'academic_head'] },
  { group: 'My learning', label: 'My quiz portal', icon: IconPlayerPlay, path: '/portal', roles: ['student'] },
  { group: 'My learning', label: 'My timetable', icon: IconCalendar, path: '/my-timetable', roles: [...teachingRoles, 'student', 'parent'] },
  { group: 'School operations', label: 'Attendance', icon: IconClipboardCheck, path: '/attendance', roles: ['admin', 'level_coordinator', ...academicRoles, ...teachingRoles] },
  { group: 'School operations', label: 'Monthly attendance', icon: IconChartLine, path: '/attendance/monthly', roles: ['admin', 'level_coordinator', ...academicRoles, ...teachingRoles] },
  { group: 'Events', label: 'Events', icon: IconCalendarEvent, path: '/events', roles: quizStaffRoles },
  { group: 'Events', label: 'Quiz Management', icon: IconPlayerPlay, path: '/quiz/manage', roles: quizStaffRoles },
  { group: 'Quiz Management', label: 'Round Library', icon: IconTrophy, path: '/quiz/round-library', roles: quizStaffRoles },
  { group: 'Quiz Management', label: 'Question bank', icon: IconBook, path: '/quiz/questions', roles: ['platform_admin', ...academicRoles, 'teacher', 'eca_coordinator', 'quiz_club_coach', 'quiz_coordinator', 'quiz_organizer'] },
  { group: 'Quiz Management', label: 'Independent GK bank', icon: IconBook, path: '/gk-bank', roles: [...academicRoles, 'teacher', 'eca_coordinator', 'quiz_club_coach', 'quiz_coordinator', 'quiz_organizer'] },
  { group: 'Quiz Management', label: 'World & country reference', icon: IconWorld, path: '/gk-world-data', roles: ['admin', 'teacher', 'eca_coordinator', 'quiz_club_coach', 'quiz_coordinator', 'quiz_organizer', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'student', 'parent'] },
  { group: 'Quiz Management', label: 'GK Knowledge Records', icon: IconBook, path: '/gk-knowledge', roles: ['platform_admin'] },
  { group: 'Quiz Management', label: 'GK Notes', icon: IconBook, path: '/gk-notes', roles: ['platform_admin', 'admin', 'teacher', 'eca_coordinator', 'quiz_club_coach', 'quiz_coordinator', 'quiz_organizer', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator', 'student', 'parent'] },
  { group: 'Quiz Management', label: 'Quizzes', icon: IconPlayerPlay, path: '/quiz/manage', roles: quizStaffRoles },
  { group: 'Academic Management', label: 'Houses', icon: IconShieldCheck, path: '/houses-groups', roles: quizStaffRoles },
  { group: 'My learning', label: 'My quiz results', icon: IconTrophy, path: '/quiz/results', roles: ['student', 'parent'] },
  { group: 'Quiz Management', label: 'Results & reports', icon: IconTrophy, path: '/quiz/results', roles: quizStaffRoles },
  { group: 'Students & families', label: 'My class students', icon: IconUsers, path: '/my-class-students', roles: ['teacher'] },
  { group: 'Students & families', label: 'Students', icon: IconSchool, path: '/students', roles: ['admin', 'teacher', 'principal', 'academic_head'] },
  { group: 'Students & families', label: 'Parents & guardians', icon: IconUsersGroup, path: '/parents', roles: ['admin', 'teacher', 'principal', 'academic_head'] },
  { group: 'Students & families', label: 'Student roster report', icon: IconClipboardList, path: '/student-roster', roles: ['admin'] },
  { group: 'Academic Management', label: 'Academic years & sessions', icon: IconCalendar, path: '/academic-years', roles: academicRoles },
  { group: 'Academic Management', label: 'Curriculum', icon: IconBook, path: '/curriculum', roles: academicRoles },
  { group: 'Academic Management', label: 'Classes & sections', icon: IconChalkboard, path: '/classes', roles: ['admin', 'academic_coordinator', 'academic_head', 'principal'] },
  { group: 'Academic Management', label: 'Subjects, books & teachers', icon: IconClipboardList, path: '/academic-management', roles: academicRoles },
  { group: 'Academic Management', label: 'Period settings', icon: IconClock, path: '/period-settings', roles: [...academicRoles, 'manager'] },
  { group: 'Academic Management', label: 'Master timetable', icon: IconCalendar, path: '/master-timetable', roles: academicRoles },
  { group: 'School operations', label: 'Enrollments', icon: IconClipboardList, path: '/enrollments', roles: ['admin'] },
  { group: 'School operations', label: 'Fees', icon: IconCash, path: '/fees', roles: ['admin'] },
  { group: 'Account', label: 'My profile', icon: IconUserCircle, path: '/my-profile', roles: ['admin', ...academicRoles, 'manager', 'level_coordinator', ...teachingRoles, 'house_coordinator', 'quiz_coordinator', 'quiz_organizer', 'student', 'parent'] },
  { group: 'Account', label: 'Change password', icon: IconLock, path: '/change-password', roles: ['admin', ...academicRoles, 'manager', 'level_coordinator', ...teachingRoles, 'house_coordinator', 'quiz_coordinator', 'quiz_organizer', 'student', 'parent'] },
  { group: 'Account', label: 'Credential requests', icon: IconShieldCheck, path: '/school-admin/credential-requests', roles: ['admin'] },
  { group: 'Account', label: 'Users', icon: IconUserCog, path: '/users', roles: ['admin'] },
];

export function AppLayout() {
  const [opened, { toggle, close }] = useDisclosure();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openedGroup, setOpenedGroup] = useState<string | null>(null);
  const [quizMenuOpen, setQuizMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    return window.localStorage.getItem('edutrack-theme') === 'dark' ? 'dark' : 'light';
  });
  useEffect(() => {
    document.documentElement.dataset.eduMode = themeMode;
    document.documentElement.style.colorScheme = themeMode;
    window.localStorage.setItem('edutrack-theme', themeMode);
  }, [themeMode]);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width: 48em)', false);
  const isNarrowSidebar = sidebarCollapsed && !isMobile;
  const visibleGroups = [...new Set(navItems.map((item) => item.group))]
    .filter((group) => group !== 'Quiz Management')
    .map((group) => ({ label: group, items: navItems.filter((item) => item.group === group && item.roles.includes(user?.role ?? '')) }))
    .filter((group) => group.items.length > 0);
  const visibleQuizLinks = navItems.filter((item) => item.group === 'Quiz Management' && item.roles.includes(user?.role ?? ''));

  const activeGroup = visibleGroups.find((group) => group.items.some((item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)))?.label
    ?? (visibleQuizLinks.some((item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)) ? 'Events' : null);
  useEffect(() => {
    if (activeGroup) setOpenedGroup(activeGroup);
    if (visibleQuizLinks.some((item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`))) setQuizMenuOpen(true);
  }, [activeGroup, location.pathname]);

  const searchableItems = navItems
    // Quiz Management is an accordion heading, not a destination of its own.
    .filter((item) => item.label !== 'Quiz Management')
    .filter((item) => item.roles.includes(user?.role ?? ''))
    .filter((item) => !searchQuery.trim() || `${item.label} ${item.group}`.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    .slice(0, 7);

  const openNavigationItem = (path: string) => {
    navigate(path);
    setSearchQuery('');
    setSearchOpen(false);
    close();
  };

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
      layout="alt"
      className={`edutrack-app-shell${isNarrowSidebar ? " is-sidebar-collapsed" : ""}`}
      header={{ height: 78 }}
      navbar={{ width: isNarrowSidebar ? 84 : 256, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="lg"
    >
      <AppShell.Header>
        <Group h="100%" px={0} justify="space-between" className="edutrack-topbar">
          <Group gap="sm" wrap="nowrap" className="topbar-leading">
            <Tooltip
              label={isNarrowSidebar ? 'Expand sidebar' : 'Collapse sidebar'}
              position="bottom"
              disabled={isMobile}
            >
              <ActionIcon
                className="edutrack-sidebar-toggle topbar-sidebar-toggle"
                variant="subtle"
                color="white"
                aria-label={isNarrowSidebar ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={() => {
                  if (isMobile) {
                    toggle();
                  } else {
                    setSidebarCollapsed((collapsed) => !collapsed);
                  }
                }}
              >
                {isNarrowSidebar ? <IconLayoutSidebarLeftExpand size={20} stroke={1.9} /> : <IconLayoutSidebarLeftCollapse size={20} stroke={1.9} />}
              </ActionIcon>
            </Tooltip>
            <Popover
              opened={searchOpen}
              onChange={setSearchOpen}
              position="bottom-start"
              width="target"
              shadow="xl"
              radius="md"
              withinPortal
            >
              <Popover.Target>
                <Box className="topbar-search-wrap">
                  <TextInput
                    className="edutrack-global-search"
                    value={searchQuery}
                    onChange={(event) => {
                      setSearchQuery(event.currentTarget.value);
                      setSearchOpen(true);
                    }}
                    onFocus={() => setSearchOpen(true)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') setSearchOpen(false);
                      if (event.key === 'Enter' && searchableItems[0]) {
                        openNavigationItem(searchableItems[0].path);
                      }
                    }}
                    placeholder="Search pages and modules..."
                    leftSection={<IconSearch size={18} stroke={2.1} />}
                    aria-label="Search pages and modules"
                    autoComplete="off"
                  />
                  <Text className="topbar-search-shortcut" size="xs">Enter ↵</Text>
                </Box>
              </Popover.Target>
              <Popover.Dropdown className="topbar-search-dropdown">
                <Text size="xs" fw={750} c="dimmed" px="sm" pb={6}>
                  QUICK NAVIGATION
                </Text>
                {searchableItems.length ? searchableItems.map((item) => (
                  <UnstyledButton
                    key={item.path}
                    className="topbar-search-result"
                    onClick={() => openNavigationItem(item.path)}
                  >
                    <item.icon size={17} stroke={1.8} />
                    <Box style={{ minWidth: 0, flex: 1 }}>
                      <Text size="sm" fw={650}>{item.label}</Text>
                      <Text size="xs" c="dimmed">{item.group}</Text>
                    </Box>
                    <IconChevronRight size={15} />
                  </UnstyledButton>
                )) : (
                  <Text size="sm" c="dimmed" px="sm" py="md">
                    No matching pages found.
                  </Text>
                )}
                <Text size="xs" c="dimmed" px="sm" pt={7}>
                  Search currently finds accessible pages, not student records.
                </Text>
              </Popover.Dropdown>
            </Popover>
          </Group>
          <Group gap="sm" wrap="nowrap" className="topbar-actions">
            <Popover
              opened={notificationsOpen}
              onChange={setNotificationsOpen}
              position="bottom-end"
              width={310}
              shadow="xl"
              radius="md"
              withinPortal
            >
              <Popover.Target>
                <UnstyledButton
                  className="icon-button edutrack-notification topbar-icon-button"
                  aria-label="Open notifications"
                >
                  <IconBell size={21} />
                </UnstyledButton>
              </Popover.Target>
              <Popover.Dropdown className="topbar-notification-dropdown">
                <Group justify="space-between" mb="sm">
                  <Text fw={750} size="sm">Notifications</Text>
                  <Badge variant="light" color="gray">Preview</Badge>
                </Group>
                <Box className="topbar-notification-empty">
                  <IconBell size={24} stroke={1.6} />
                  <Text size="sm" fw={650}>Notification feed not connected</Text>
                  <Text size="xs" c="dimmed" ta="center">
                    This button is ready for the live notification service. No sample alerts are being shown.
                  </Text>
                </Box>
              </Popover.Dropdown>
            </Popover>
            <ActionIcon
              className="topbar-icon-button topbar-display-settings"
              variant="subtle"
              color="white"
              aria-label={themeMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={themeMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => setThemeMode((mode) => mode === 'dark' ? 'light' : 'dark')}
            >
              {themeMode === 'dark' ? <IconSun size={19} /> : <IconMoon size={19} />}
            </ActionIcon>
            <Menu position="bottom-end" shadow="lg" width={230} withinPortal>
              <Menu.Target>
                <UnstyledButton
                  className="header-profile-trigger topbar-profile"
                  aria-label="Open profile and account menu"
                >
                  <Group gap={8} wrap="nowrap">
                    <Avatar radius="xl" color="blue" src={user?.profileImage}>
                      {(user?.username || user?.email || 'U').slice(0, 2).toUpperCase()}
                    </Avatar>
                    <Box visibleFrom="sm" style={{ textAlign: 'left', minWidth: 0 }}>
                      <Text size="sm" fw={700} truncate>
                        {user?.username || user?.email || 'My account'}
                      </Text>
                      <Text size="xs" c="dimmed" tt="capitalize">
                        {user?.role?.replaceAll('_', ' ')}
                      </Text>
                    </Box>
                    <IconChevronDown size={16} />
                  </Group>
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown className="topbar-profile-dropdown">
                <Box className="topbar-profile-summary">
                  <Avatar radius="xl" size="lg" color="blue" src={user?.profileImage}>
                    {(user?.username || user?.email || 'U').slice(0, 2).toUpperCase()}
                  </Avatar>
                  <Box style={{ minWidth: 0, flex: 1 }}>
                    <Text size="sm" fw={750} truncate>
                      {user?.username || 'My account'}
                    </Text>
                    <Text size="xs" c="dimmed" truncate>
                      {user?.email || 'Signed-in account'}
                    </Text>
                    <Badge mt={5} size="xs" variant="light" tt="capitalize">
                      {user?.role?.replaceAll('_', ' ')}
                    </Badge>
                  </Box>
                </Box>
                <Menu.Divider />
                <Menu.Label>ACCOUNT</Menu.Label>
                <Menu.Item leftSection={<IconUserCircle size={16} />} onClick={() => navigate('/my-profile')}>
                  My profile
                </Menu.Item>
                {(user?.role === 'student' || user?.role === 'parent') && (
                  <Menu.Item leftSection={<IconSchool size={16} />} onClick={() => navigate('/portal')}>
                    My portal
                  </Menu.Item>
                )}
                <Menu.Item leftSection={<IconSettings size={16} />} onClick={() => navigate('/change-password')}>
                  Account settings
                </Menu.Item>
                {user?.role === 'admin' && (
                  <Menu.Item leftSection={<IconUserCircle size={16} />} onClick={() => navigate('/users')}>
                    User management
                  </Menu.Item>
                )}
                <Menu.Divider />
                <Menu.Item color="red" leftSection={<IconLogout size={16} />} onClick={handleLogout}>
                  Sign out
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p={0} className={`sidebar-shell${isNarrowSidebar ? ' sidebar-collapsed' : ''}`}>
        <Box className="sidebar-brand">
          <Group gap="sm" wrap="nowrap" className="sidebar-brand-main">
            <div className="brand-mark edutrack-brand-mark"><img src="/favicon.svg" alt="EduTrack" /></div>
            {!isNarrowSidebar && (
              <Box className="edutrack-brand-copy">
                <Text fw={850} size="lg">EduTrack 2083</Text>
                <Text size="xs">Smart Education Platform</Text>
              </Box>
            )}
          </Group>
        </Box>
        <Box className="sidebar-navigation">
          {isNarrowSidebar ? (
            <Stack gap={7} className="sidebar-collapsed-groups">
              <Tooltip label="Dashboard" position="right" openDelay={250}>
                <UnstyledButton className={`sidebar-collapsed-icon${location.pathname === '/dashboard' ? ' is-active' : ''}`} onClick={() => { navigate('/dashboard'); close(); }}>
                  <IconLayoutDashboard size={20} stroke={1.9} />
                </UnstyledButton>
              </Tooltip>
              {visibleGroups.filter((group) => group.label !== 'Overview').map((group) => {
                const active = group.items.some((item) => item.path === '/quiz' ? location.pathname === '/quiz'
                  : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`));
                const GroupIcon = group.items[0]?.icon ?? IconChevronRight;
                return (
                  <Menu key={group.label} position="right-start" offset={12} shadow="md" width={236}
                    trigger="hover" openDelay={100} closeDelay={180} withinPortal>
                    <Menu.Target>
                      <UnstyledButton className={`sidebar-collapsed-icon sidebar-group-trigger${active ? ' is-active' : ''}`} aria-label={group.label}>
                        <GroupIcon size={20} stroke={1.9} />
                      </UnstyledButton>
                    </Menu.Target>
                    <Menu.Dropdown className="sidebar-flyout">
                      <Menu.Label>{group.label}</Menu.Label>
                      {group.items.map((item) => {
                        if (item.label === 'Quiz Management') {
                          const quizActive = visibleQuizLinks.some((link) => location.pathname === link.path || location.pathname.startsWith(`${link.path}/`));
                          return (
                            <Menu key="quiz-management-flyout" position="right-start" offset={6}
                              trigger="hover" openDelay={80} closeDelay={220} withinPortal={false}
                              shadow="md" width={224}>
                              <Menu.Target>
                                <Menu.Item
                                  rightSection={<IconChevronRight size={15} />}
                                  leftSection={<IconPlayerPlay size={17} stroke={1.8} />}
                                  className={quizActive ? 'sidebar-flyout-item is-active' : 'sidebar-flyout-item'}
                                  closeMenuOnClick={false}>
                                  Quiz Management
                                </Menu.Item>
                              </Menu.Target>
                              <Menu.Dropdown className="sidebar-flyout sidebar-flyout-nested">
                                <Menu.Label>QUIZ MANAGEMENT</Menu.Label>
                                {visibleQuizLinks.map((link) => {
                                  const linkActive = location.pathname === link.path || location.pathname.startsWith(`${link.path}/`);
                                  return (
                                    <Menu.Item key={link.path} leftSection={<link.icon size={17} stroke={1.8} />}
                                      className={linkActive ? 'sidebar-flyout-item is-active' : 'sidebar-flyout-item'}
                                      onClick={() => { navigate(link.path); close(); }}>
                                      {link.label}
                                    </Menu.Item>
                                  );
                                })}
                              </Menu.Dropdown>
                            </Menu>
                          );
                        }
                        const itemActive = item.path === '/quiz' ? location.pathname === '/quiz'
                          : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
                        return (
                          <Menu.Item key={item.path} leftSection={<item.icon size={17} stroke={1.8} />}
                            className={itemActive ? 'sidebar-flyout-item is-active' : 'sidebar-flyout-item'}
                            onClick={() => { navigate(item.path); close(); }}>
                            {item.label}
                          </Menu.Item>
                        );
                      })}
                    </Menu.Dropdown>
                  </Menu>
                );
              })}
            </Stack>
          ) : (
            <Stack gap={5} className="sidebar-menu-stack">
              <UnstyledButton
                className={`sidebar-menu-link sidebar-dashboard-link${location.pathname === '/dashboard' ? ' is-active' : ''}`}
                onClick={() => { navigate('/dashboard'); close(); }}
                aria-current={location.pathname === '/dashboard' ? 'page' : undefined}
              >
                <span className="sidebar-nav-icon"><IconLayoutDashboard size={19} stroke={1.9} /></span>
                <Text size="sm" fw={700}>Dashboard</Text>
              </UnstyledButton>

              <Accordion
                value={openedGroup}
                onChange={setOpenedGroup}
                variant="default"
                radius={0}
                className="sidebar-accordion"
                chevronPosition="right"
                multiple={false}
              >
                {visibleGroups.filter((group) => group.label !== 'Overview').map((group) => {
                  const GroupIcon = group.items[0]?.icon ?? IconChevronRight;
                  const groupActive = group.items.some((item) => item.path === '/quiz' ? location.pathname === '/quiz'
                    : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`));
                  return (
                    <Accordion.Item key={group.label} value={group.label} className={groupActive ? 'sidebar-accordion-item has-active-route' : 'sidebar-accordion-item'}>
                      <Accordion.Control>
                        <Group gap={11} wrap="nowrap" className="sidebar-group-heading">
                          <span className="sidebar-nav-icon"><GroupIcon size={18} stroke={1.9} /></span>
                          <Text size="sm" fw={750}>{group.label}</Text>
                        </Group>
                      </Accordion.Control>
                      <Accordion.Panel>
                        <Stack gap={0} className="sidebar-group-links">
                          {group.items.map((item) => {
                            const active = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
                            if (item.label === 'Quiz Management') {
                              const quizActive = visibleQuizLinks.some((link) => location.pathname === link.path || location.pathname.startsWith(link.path + '/'));
                              return <Box key="quiz-management" className={'sidebar-submenu' + (quizActive ? ' has-active-route' : '')}>
                                <UnstyledButton className={'sidebar-menu-link sidebar-submenu-trigger' + (quizActive ? ' is-active' : '')} onClick={() => setQuizMenuOpen((value) => !value)} aria-expanded={quizMenuOpen}>
                                  <span className="sidebar-nav-icon"><IconPlayerPlay size={17} stroke={1.85} /></span>
                                  <Text size="sm" fw={650} truncate>Quiz Management</Text><IconChevronDown size={15} className={quizMenuOpen ? 'is-rotated' : ''} />
                                </UnstyledButton>
                                {quizMenuOpen && <Stack gap={0} className="sidebar-submenu-links">
                                  {visibleQuizLinks.map((link) => {
                                    const linkActive = location.pathname === link.path || location.pathname.startsWith(link.path + '/');
                                    return <UnstyledButton key={link.path} className={'sidebar-menu-link' + (linkActive ? ' is-active' : '')} onClick={() => { navigate(link.path); close(); }} aria-current={linkActive ? 'page' : undefined}>
                                      <span className="sidebar-nav-icon"><link.icon size={16} stroke={1.85} /></span><Text size="sm" fw={600} truncate>{link.label}</Text>
                                    </UnstyledButton>;
                                  })}
                                </Stack>}
                              </Box>;
                            }
                            return <UnstyledButton key={item.path} className={'sidebar-menu-link' + (active ? ' is-active' : '')} onClick={() => { navigate(item.path); close(); }} aria-current={active ? 'page' : undefined}>
                              <span className="sidebar-nav-icon"><item.icon size={17} stroke={1.85} /></span><Text size="sm" fw={600} truncate>{item.label}</Text>
                            </UnstyledButton>;
                          })}
                        </Stack>
                      </Accordion.Panel>
                    </Accordion.Item>
                  );
                })}
              </Accordion>
            </Stack>
          )}
        </Box>

        <Box className={`sidebar-profile${isNarrowSidebar ? ' sidebar-profile-collapsed' : ''}`}>
          <Menu
            position={isNarrowSidebar ? 'right-end' : 'top-start'}
            offset={isNarrowSidebar ? 12 : 8}
            width={248}
            shadow="xl"
            radius="md"
            withinPortal
            trigger={isNarrowSidebar ? 'click-hover' : 'click'}
            openDelay={120}
            closeDelay={180}
          >
            <Menu.Target>
              <UnstyledButton
                className={`sidebar-profile-trigger${isNarrowSidebar ? ' is-collapsed' : ''}`}
                aria-label="Open profile and account menu"
                title={isNarrowSidebar ? (user?.username || user?.email || 'My account') : undefined}
              >
                <Avatar radius="xl" color="blue" src={user?.profileImage} size="md">
                  {(user?.username || user?.email || 'U').slice(0, 2).toUpperCase()}
                </Avatar>
                {!isNarrowSidebar && (
                  <>
                    <Box className="sidebar-profile-identity">
                      <Text fw={750} size="sm" truncate>{user?.username || user?.email || 'My account'}</Text>
                      <Text size="xs" tt="capitalize" truncate>{user?.role?.replaceAll('_', ' ')}</Text>
                    </Box>
                    <IconChevronDown size={16} className="sidebar-profile-chevron" />
                  </>
                )}
              </UnstyledButton>
            </Menu.Target>
            <Menu.Dropdown className="sidebar-account-dropdown">
              <Box className="sidebar-account-summary">
                <Avatar radius="xl" color="blue" size="lg" src={user?.profileImage}>
                  {(user?.username || user?.email || 'U').slice(0, 2).toUpperCase()}
                </Avatar>
                <Box style={{ minWidth: 0, flex: 1 }}>
                  <Text size="sm" fw={750} truncate>{user?.username || 'My account'}</Text>
                  <Text size="xs" c="dimmed" truncate>{user?.email || 'Signed-in account'}</Text>
                  <Badge mt={5} size="xs" variant="light" tt="capitalize">{user?.role?.replaceAll('_', ' ')}</Badge>
                </Box>
              </Box>
              <Menu.Divider />
              <Menu.Item leftSection={<IconUserCircle size={16} />} onClick={() => navigate('/my-profile')}>My profile</Menu.Item>
              {(user?.role === 'student' || user?.role === 'parent') && (
                <Menu.Item leftSection={<IconSchool size={16} />} onClick={() => navigate('/portal')}>My portal</Menu.Item>
              )}
              <Menu.Item leftSection={<IconSettings size={16} />} onClick={() => navigate('/change-password')}>Account settings</Menu.Item>
              {user?.role === 'admin' && (
                <Menu.Item leftSection={<IconUserCog size={16} />} onClick={() => navigate('/users')}>User management</Menu.Item>
              )}
              <Menu.Divider />
              <Menu.Item color="red" leftSection={<IconLogout size={16} />} onClick={handleLogout}>Sign out</Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Box>
      </AppShell.Navbar>

      <AppShell.Main className="school-main-scroll">
        <Box className="page-breadcrumb-wrap">
          <Breadcrumbs separator="›" className="page-breadcrumbs">
            <Anchor component="button" type="button" onClick={() => navigate('/dashboard')}>Home</Anchor>
            {(() => {
              const current = navItems
                .filter((item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`))
                .sort((left, right) => right.path.length - left.path.length)[0];
              if (!current) return <Text size="sm" fw={600}>Page</Text>;
              const groupHome = navItems.find((item) => item.group === current.group);
              return (
                <>
                  {current.group !== 'Overview' && <Anchor component="button" type="button" onClick={() => navigate(groupHome?.path ?? current.path)}>{current.group}</Anchor>}
                  <Text size="sm" fw={650}>{current.label}</Text>
                </>
              );
            })()}
          </Breadcrumbs>
        </Box>
        <Outlet />
        <Box component="footer" className="app-copyright-bar">
          <Text size="xs">© {new Date().getFullYear()} EduTrack 2083. All rights reserved.</Text>
          <Text size="xs" className="app-copyright-caption">Smart Education Platform · Nepal</Text>
        </Box>
      </AppShell.Main>
    </AppShell>
  );
}
