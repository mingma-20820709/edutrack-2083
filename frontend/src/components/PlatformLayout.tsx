import { AppShell, Avatar, Badge, Breadcrumbs, Anchor, Divider, Group, NavLink, Stack, Text } from '@mantine/core';
import {
  IconActivity, IconBell, IconBuilding, IconChartBar, IconCreditCard,
  IconLayoutDashboard, IconLock, IconSchool, IconShield, IconUsers, IconBook, IconFlag, IconMap2,
} from '@tabler/icons-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/useAuth';

const sections = [
  {
    label: 'System',
    items: [
      { label: 'Dashboard', path: '/platform', icon: IconLayoutDashboard, active: 'exact' as const },
      { label: 'Activity Log', path: '#activity', icon: IconActivity, planned: true },
    ],
  },
  {
    label: 'Tenant Management',
    items: [
      { label: 'Schools', path: '/platform#schools', icon: IconBuilding },
      { label: 'Subscription Plans', path: '#plans', icon: IconCreditCard, planned: true },
      { label: 'Subscriptions', path: '#subscriptions', icon: IconCreditCard, planned: true },
    ],
  },
  {
    label: 'Independent GK',
    items: [
      { label: 'GK Question Bank', path: '/platform/gk-bank', icon: IconBook },
      { label: 'Knowledge Records', path: '/platform/gk-knowledge', icon: IconBook },
      { label: 'GK Notes', path: '/platform/gk-notes', icon: IconBook },
      { label: 'Countries & Geography', path: '/platform/gk-master-data', icon: IconBuilding },
      { label: 'Nepal Geographic Explorer', path: '/platform/gk-geography', icon: IconMap2 },
      { label: 'Comparisons & Generation', path: '/platform/gk-comparisons', icon: IconChartBar },
      { label: 'Correction Reports', path: '/platform/gk-reports', icon: IconFlag },
    ],
  },
  {
    label: 'User Management',
    items: [
      { label: 'All Users', path: '#users', icon: IconUsers, planned: true },
      { label: 'Roles', path: '#roles', icon: IconShield, planned: true },
      { label: 'Permissions', path: '#permissions', icon: IconLock, planned: true },
    ],
  },
];

export function PlatformLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <AppShell
      className="platform-shell"
      header={{ height: 62 }}
      navbar={{ width: 252, breakpoint: 'sm' }}
      padding={0}
    >
      <AppShell.Header className="platform-header">
        <Group h="100%" px="lg" justify="space-between">
          <Group gap="sm">
            <IconSchool size={23} color="#68a9f5" />
            <Text fw={800} size="lg">EduTrack Admin</Text>
          </Group>
          <Group gap="md">
            <Badge variant="light" color="blue">PLATFORM</Badge>
            <IconBell size={19} color="#a1a1aa" />
            <Avatar size="sm" color="dark">{(user?.username || user?.email || 'SA').slice(0, 2).toUpperCase()}</Avatar>
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Navbar className="platform-navbar" p="md">
        <Stack gap="lg">
          {sections.map((section) => (
            <div key={section.label}>
              <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb="xs" px="xs">{section.label}</Text>
              <Stack gap={4}>
                {section.items.map((item) => item.planned ? (
                  <NavLink
                    key={item.label}
                    label={item.label}
                    leftSection={<item.icon size={18} stroke={1.7} />}
                    disabled
                    rightSection={<Badge size="xs" color="gray" variant="light">Soon</Badge>}
                    className="platform-nav-link"
                  />
                ) : (
                  <NavLink
                    key={item.label}
                    component={Link}
                    to={item.path}
                    label={item.label}
                    leftSection={<item.icon size={18} stroke={1.7} />}
                    active={'active' in item && item.active === 'exact' ? location.pathname === item.path : item.path === '/platform#schools' ? location.pathname === '/platform' : location.pathname.startsWith(item.path)}
                    className="platform-nav-link"
                  />
                ))}
              </Stack>
            </div>
          ))}
          <Divider color="#27272a" />
          <NavLink
            component={Link}
            to="/platform/shared-academic-review"
            label="Shared Question Review"
            leftSection={<IconBook size={18} />}
            active={location.pathname.startsWith('/platform/shared-academic-review')}
            className="platform-nav-link"
          />
          <NavLink
            component={Link}
            to="/platform/credential-requests"
            label="Credential Requests"
            leftSection={<IconChartBar size={18} />}
            active={location.pathname.startsWith('/platform/credential-requests')}
            className="platform-nav-link"
          />
        </Stack>
        <Text size="xs" c="dimmed" mt="auto" px="xs">EduTrack Platform · Nepal</Text>
      </AppShell.Navbar>
      <AppShell.Main className="platform-main">
        <div className="platform-main-scroll">
          <Breadcrumbs separator="›" className="platform-breadcrumbs">
            <Anchor component="button" type="button" onClick={() => navigate('/platform')}>Platform</Anchor>
            <Text size="sm" fw={650}>
              {location.pathname.startsWith('/platform/shared-academic-review') ? 'Shared Question Review'
                : location.pathname.startsWith('/platform/credential-requests') ? 'Credential Requests'
                  : location.pathname.startsWith('/platform/gk-bank') ? 'Independent GK Question Bank'
                     : location.pathname.startsWith('/platform/gk-comparisons') ? 'Comparisons & Auto-generation'
                      : location.pathname.startsWith('/platform/gk-geography') ? 'Nepal Geographic Explorer'
                      : location.pathname.startsWith('/platform/gk-master-data') ? 'Countries, Geography & Organizations'
                      
                      : location.pathname.startsWith('/platform/gk-notes') ? 'GK Notes'
                      : location.pathname.startsWith('/platform/gk-knowledge') ? 'GK Knowledge Records'
                      : location.pathname.startsWith('/platform/gk-reports') ? 'GK Correction Reports'
                      : location.pathname.startsWith('/platform/schools/') ? 'School Details' : 'Dashboard'}
            </Text>
          </Breadcrumbs>
          <Outlet />
          <footer className="app-copyright-bar platform-copyright-bar">
            <Text size="xs">© {new Date().getFullYear()} EduTrack 2083. All rights reserved.</Text>
            <Text size="xs" className="app-copyright-caption">Platform Administration · Nepal</Text>
          </footer>
        </div>
      </AppShell.Main>
    </AppShell>
  );
}
