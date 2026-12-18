import { Avatar, Badge, Card, Divider, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import { IconAt, IconCalendar, IconId, IconMapPin, IconPhone, IconBriefcase, IconShieldCheck, IconUserCircle } from '@tabler/icons-react';
import { useAuth } from '../lib/useAuth';
import { formatNepaliDate } from '../lib/calendarDates';

function Detail({ icon, label, value }: { icon: ReactNode; label: string; value?: string | null }) {
  return (
    <Group gap="sm" wrap="nowrap" align="flex-start" className="profile-detail-row">
      <span className="profile-detail-icon">{icon}</span>
      <Stack gap={2} style={{ minWidth: 0, flex: 1 }}>
        <Text size="xs" c="dimmed" fw={700} tt="uppercase" lts=".07em">{label}</Text>
        <Text fw={600} style={{ overflowWrap: 'anywhere' }}>{value?.trim() || 'Not provided'}</Text>
      </Stack>
    </Group>
  );
}

export function UserProfilePage() {
  const { user } = useAuth();
  if (!user) return <div className="page"><Text c="dimmed">Your profile is unavailable.</Text></div>;

  const displayName = user.displayName || user.username || user.email || 'My profile';
  const role = user.role.replaceAll('_', ' ');

  return (
    <main className="page user-profile-page">
      <Stack gap="xs" mb="xl">
        <Text className="eyebrow-label">PERSONAL ACCOUNT</Text>
        <Title order={1}>My profile</Title>
        <Text c="dimmed">Your account identity and contact information.</Text>
      </Stack>

      <Card className="user-profile-hero" radius="xl" p="xl" withBorder>
        <Group align="center" gap="lg" wrap="wrap">
          <Avatar src={user.profileImage} size={104} radius="xl" color="indigo">
            {displayName.slice(0, 2).toUpperCase()}
          </Avatar>
          <Stack gap={5} style={{ flex: 1, minWidth: 220 }}>
            <Title order={2}>{displayName}</Title>
            {user.displayNameNepali && <Text size="lg">{user.displayNameNepali}</Text>}
            <Group gap="xs">
              <Badge variant="light" color="indigo" size="lg" tt="capitalize">{role}</Badge>
              <Badge variant="light" color={user.isActive ? 'teal' : 'red'} size="lg">{user.isActive ? 'Active account' : 'Inactive account'}</Badge>
              {user.isEmailVerified && <Badge variant="light" color="green">Email verified</Badge>}
            </Group>
          </Stack>
        </Group>
      </Card>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg" mt="lg">
        <Card className="user-profile-card" radius="lg" p="lg" withBorder>
          <Group gap="sm" mb="md">
            <IconUserCircle size={21} />
            <Title order={3}>Personal information</Title>
          </Group>
          <Stack gap="md">
            <Detail icon={<IconId size={18} />} label="Username" value={user.username} />
            <Divider />
            <Detail icon={<IconAt size={18} />} label="Email address" value={user.email} />
            <Divider />
            <Detail icon={<IconPhone size={18} />} label="Phone number" value={user.phoneNumber} />
            <Divider />
            <Detail icon={<IconCalendar size={18} />} label="Account created" value={user.createdAt ? formatNepaliDate(user.createdAt) : undefined} />
          </Stack>
        </Card>

        <Card className="user-profile-card" radius="lg" p="lg" withBorder>
          <Group gap="sm" mb="md">
            <IconMapPin size={21} />
            <Title order={3}>Address and work</Title>
          </Group>
          <Stack gap="md">
            <Detail icon={<IconMapPin size={18} />} label="Permanent address" value={user.permanentAddress} />
            <Divider />
            <Detail icon={<IconMapPin size={18} />} label="Temporary address" value={user.temporaryAddress} />
            <Divider />
            <Detail icon={<IconBriefcase size={18} />} label="Occupation" value={user.occupation} />
            <Divider />
            <Detail icon={<IconBriefcase size={18} />} label="Employer / organization" value={user.employerName} />
            <Divider />
            <Detail icon={<IconMapPin size={18} />} label="Workplace address" value={user.workplaceAddress} />
          </Stack>
        </Card>

        <Card className="user-profile-card" radius="lg" p="lg" withBorder>
          <Group gap="sm" mb="md">
            <IconShieldCheck size={21} />
            <Title order={3}>Account access</Title>
          </Group>
          <Stack gap="md">
            <Detail icon={<IconShieldCheck size={18} />} label="Assigned role" value={role} />
            <Divider />
            <Detail icon={<IconShieldCheck size={18} />} label="Account status" value={user.isActive ? 'Active' : 'Inactive'} />
            <Divider />
            <Detail icon={<IconShieldCheck size={18} />} label="Password setup" value={user.mustChangePassword ? 'Password change required' : 'Password configured'} />
          </Stack>
        </Card>

        {(user.spouseName || user.spousePhoneNumber || user.spouseOccupation || user.spouseEmployerName || user.spouseWorkplaceAddress) && (
          <Card className="user-profile-card" radius="lg" p="lg" withBorder>
            <Group gap="sm" mb="md">
              <IconUserCircle size={21} />
              <Title order={3}>Additional family details</Title>
            </Group>
            <Stack gap="md">
              <Detail icon={<IconUserCircle size={18} />} label="Spouse name" value={user.spouseName} />
              <Divider />
              <Detail icon={<IconPhone size={18} />} label="Spouse phone" value={user.spousePhoneNumber} />
              <Divider />
              <Detail icon={<IconBriefcase size={18} />} label="Spouse occupation" value={user.spouseOccupation} />
              <Divider />
              <Detail icon={<IconBriefcase size={18} />} label="Spouse employer" value={user.spouseEmployerName} />
              <Divider />
              <Detail icon={<IconMapPin size={18} />} label="Spouse workplace" value={user.spouseWorkplaceAddress} />
            </Stack>
          </Card>
        )}
      </SimpleGrid>
      <Text c="dimmed" size="xs" mt="lg">If any information is missing or incorrect, contact your school administrator to update your account record.</Text>
    </main>
  );
}
