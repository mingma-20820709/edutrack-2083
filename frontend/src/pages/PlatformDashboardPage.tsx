import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Anchor, Avatar, Badge, Button, Card, Container, Group, Loader, Pagination,
  SimpleGrid, Stack, Table, Text, TextInput, Title,
} from '@mantine/core';
import {
  IconBuilding, IconSchool, IconBriefcase, IconCurrencyRupee,
  IconChartBar, IconBell, IconLogout,
} from '@tabler/icons-react';
import api from '../lib/api';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/useAuth';

interface Summary {
  schools: { total: number; active: number; inactive: number };
  students: { total: number };
  teachers: { total: number };
  users: { total: number };
  monthlyGrowth: Array<{ month: string; year: number; count: number }>;
  revenue: { monthlyRecurring: number | null; currency: string; available: boolean };
  credentialRequests: { pending: number };
  generatedAt: string;
}
interface SchoolRow {
  _id: string;
  name: string;
  code: string;
  contactEmail?: string;
  contactPhone?: string;
  isActive: boolean;
  userCount: number;
  studentCount: number;
  teacherCount: number;
  createdAt?: string;
}
interface GkOperationsSummary {
  pendingQuestions: number | null;
  pendingKnowledgeRecords: number | null;
  openReports: number | null;
  totalNotes: number | null;
  pendingComparisons: number | null;
  pendingEntities: number | null;
  pendingRelationships: number | null;
}
interface CountResponse {
  total?: number;
  items?: Array<{ status?: string; publicationStatus?: string; verificationStatus?: string }>;
  data?: Array<{ status?: string; publicationStatus?: string; verificationStatus?: string }>;
  pagination?: { total?: number };
}
interface SchoolResponse {
  data: SchoolRow[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

const number = (value: number) => new Intl.NumberFormat('en-IN').format(value);

export function PlatformDashboardPage() {
  const { user, logout } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [schools, setSchools] = useState<SchoolResponse | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gkOperations, setGkOperations] = useState<GkOperationsSummary | null>(null);
  const [gkOperationsLoading, setGkOperationsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.get<Summary>('/platform/dashboard/summary'),
      api.get<SchoolResponse>('/platform/schools', { params: { search, page, limit: 10 } }),
    ]).then(([summaryResponse, schoolsResponse]) => {
      if (!active) return;
      setSummary(summaryResponse.data);
      setSchools(schoolsResponse.data);
    }).catch(() => {
      if (active) setError('Could not load platform data. Please refresh or sign in again.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [search, page]);

  useEffect(() => {
    let active = true;
    setGkOperationsLoading(true);
    Promise.allSettled([
      api.get<CountResponse>('/gk/questions', { params: { status: 'pending', page: 1, limit: 1 } }),
      api.get<CountResponse>('/gk/knowledge-records', { params: { verificationStatus: 'needs_review', page: 1, limit: 1 } }),
      api.get<CountResponse>('/gk/question-reports', { params: { status: 'open', page: 1, limit: 1 } }),
      api.get<CountResponse>('/gk/notes', { params: { page: 1, limit: 1 } }),
      api.get<CountResponse>('/gk/comparisons/snapshots', { params: { publicationStatus: 'pending', page: 1, limit: 1 } }),
      api.get<CountResponse>('/gk/entities', { params: { publicationStatus: 'pending', page: 1, limit: 1 } }),
      api.get<CountResponse>('/gk/entity-relationships', { params: { publicationStatus: 'pending', page: 1, limit: 1 } }),
    ]).then((requests) => {
      if (!active) return;
      const total = (result: PromiseSettledResult<{ data: CountResponse }>) => {
        if (result.status !== 'fulfilled') return null;
        const value = result.value.data;
        return value.total ?? value.pagination?.total ?? null;
      };
      setGkOperations({
        pendingQuestions: total(requests[0]),
        pendingKnowledgeRecords: total(requests[1]),
        openReports: total(requests[2]),
        totalNotes: total(requests[3]),
        pendingComparisons: total(requests[4]),
        pendingEntities: total(requests[5]),
        pendingRelationships: total(requests[6]),
      });
    }).finally(() => { if (active) setGkOperationsLoading(false); });
    return () => { active = false; };
  }, []);

  const growthMax = useMemo(
    () => Math.max(1, ...(summary?.monthlyGrowth.map((item) => item.count) ?? [1])),
    [summary],
  );
  const cards = [
    { label: 'Total Active Schools', value: summary?.schools.active, note: `${number(summary?.schools.total ?? 0)} registered schools`, icon: IconBuilding, tone: '#43c59e' },
    { label: 'Total Students', value: summary?.students.total, note: 'Across all tenants', icon: IconSchool, tone: '#68a9f5' },
    { label: 'Monthly Recurring Revenue', value: summary?.revenue.available && summary.revenue.monthlyRecurring !== null ? `NPR ${number(summary.revenue.monthlyRecurring)}` : 'Not configured', note: 'Subscription billing not connected', icon: IconCurrencyRupee, tone: '#e8b84e' },
    { label: 'Total Teachers', value: summary?.teachers.total, note: 'Across all tenants', icon: IconBriefcase, tone: '#68a9f5' },
  ];

  const signOut = async () => { await logout(); };

  return (
    <Container fluid px={{ base: 'sm', md: 'xl' }} py="lg" className="platform-dashboard">
      <Stack gap="lg">
        <Group justify="space-between" align="center">
          <div>
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" style={{ letterSpacing: 1.5 }}>EduTrack · Platform control</Text>
            <Title order={2}>Dashboard</Title>
          </div>
          <Group gap="sm">
            <Button component={Link} to="/platform/credential-requests" variant="light" leftSection={<IconBell size={16} />}>
              Requests ({summary?.credentialRequests.pending ?? 0})
            </Button>
            <Avatar color="blue" radius="xl">{(user?.username || user?.email || 'SA').slice(0, 2).toUpperCase()}</Avatar>
            <Button variant="subtle" color="gray" leftSection={<IconLogout size={16} />} onClick={() => void signOut()}>Sign out</Button>
          </Group>
        </Group>

        <Card radius="lg" p="md" className="platform-welcome">
          <Group justify="space-between">
            <Group gap="sm">
              <Avatar color="blue" size="xl">{(user?.username || 'SA').slice(0, 2).toUpperCase()}</Avatar>
              <div>
                <Text fw={700}>Welcome</Text>
                <Text size="sm" c="dimmed">Platform Administrator</Text>
              </div>
            </Group>
            <Badge color="teal" variant="light">Secure platform session</Badge>
          </Group>
        </Card>

        {error && <Alert color="red" title="Unable to load dashboard">{error}</Alert>}

        <SimpleGrid cols={{ base: 1, sm: 2, xl: 4 }} spacing="md">
          {cards.map((card) => (
            <Card key={card.label} radius="lg" p="lg" className="platform-metric">
              <Group justify="space-between" align="center">
                <Text size="sm" c="dimmed" fw={600}>{card.label}</Text>
                <card.icon size={21} color={card.tone} />
              </Group>
              <Title order={2} mt="xs" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {loading ? '—' : card.value === undefined ? '—' : typeof card.value === 'number' ? number(card.value) : card.value}
              </Title>
              <Text size="xs" mt="xs" style={{ color: card.tone }}>{card.note}</Text>
            </Card>
          ))}
        </SimpleGrid>

        <Card radius="lg" p="lg" className="platform-panel">
          <Group justify="space-between" align="center" mb="sm">
            <div>
              <Text fw={700}>Independent GK · Global content control</Text>
              <Text size="xs" c="dimmed">Centrally governed knowledge and reusable questions for every school.</Text>
            </div>
            <Badge color="teal" variant="light">Platform owned</Badge>
          </Group>
          <SimpleGrid cols={{ base: 1, sm: 2, xl: 4 }} spacing="sm" mb="md">
            {[
              { label: 'Questions awaiting review', value: gkOperations?.pendingQuestions, href: '/platform/gk-bank' },
              { label: 'Knowledge needing verification', value: gkOperations?.pendingKnowledgeRecords, href: '/platform/gk-knowledge' },
              { label: 'Open correction reports', value: gkOperations?.openReports, href: '/platform/gk-reports' },
              { label: 'GK Notes in library', value: gkOperations?.totalNotes, href: '/platform/gk-notes' },
              { label: 'Comparison snapshots pending', value: gkOperations?.pendingComparisons, href: '/platform/gk-comparisons' },
              { label: 'Master entities pending', value: gkOperations?.pendingEntities, href: '/platform/gk-master-data' },
              { label: 'Entity relationships pending', value: gkOperations?.pendingRelationships, href: '/platform/gk-master-data' },
            ].map((item) => (
              <Card key={item.label} component={Link} to={item.href} withBorder radius="md" p="sm" style={{ textDecoration: 'none' }}>
                <Text size="xs" c="dimmed" fw={600}>{item.label}</Text>
                <Title order={3} mt={4}>{gkOperationsLoading || item.value === null || item.value === undefined ? '—' : number(item.value)}</Title>
              </Card>
            ))}
          </SimpleGrid>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <Button component={Link} to="/platform/gk-comparisons" variant="light" leftSection={<IconChartBar size={16} />}>
              Comparisons & question generation
            </Button>
            <Button component={Link} to="/platform/gk-master-data" variant="light" leftSection={<IconBuilding size={16} />}>
              Countries, geography & organizations
            </Button>
            <Button component={Link} to="/platform/gk-knowledge" variant="light" leftSection={<IconSchool size={16} />}>
              Manage knowledge records
            </Button>
            <Button component={Link} to="/platform/gk-bank" variant="light" leftSection={<IconChartBar size={16} />}>
              Review GK questions
            </Button>
            <Button component={Link} to="/platform/gk-notes" variant="light" leftSection={<IconSchool size={16} />}>
              Edit and publish GK Notes
            </Button>
            <Button component={Link} to="/platform/gk-reports" variant="light" leftSection={<IconBell size={16} />}>
              Resolve GK reports
            </Button>
          </SimpleGrid>
          <Text size="xs" c="dimmed" mt="sm">Queue counts come from the platform-only global GK APIs. A dash means that the specific count could not be loaded; it is not treated as zero.</Text>
        </Card>

        <Card radius="lg" p="lg" className="platform-panel">
          <Group justify="space-between" mb="md">
            <div>
              <Text fw={700}>Tenant Growth · Last 12 Months</Text>
              <Text size="xs" c="dimmed">New school registrations by month</Text>
            </div>
            <IconChartBar size={20} color="#68a9f5" />
          </Group>
          {loading && !summary ? <Loader size="sm" /> : (
            <div className="platform-growth-chart">
              {(summary?.monthlyGrowth ?? []).map((item, index) => (
                <div className="platform-growth-column" key={`${item.year}-${item.month}-${index}`} title={`${item.month} ${item.year}: ${item.count} new schools`}>
                  <Text size="xs" fw={600}>{item.count || ''}</Text>
                  <div className="platform-growth-track">
                    <div className="platform-growth-bar" style={{ height: `${Math.max(item.count ? 8 : 0, (item.count / growthMax) * 100)}%` }} />
                  </div>
                  <Text size="xs" c="dimmed">{item.month} '{String(item.year).slice(-2)}</Text>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card radius="lg" p={0} className="platform-panel" id="schools">
          <Group justify="space-between" p="lg">
            <div>
              <Text fw={700}>Recent Schools</Text>
              <Text size="xs" c="dimmed">All registered schools across EduTrack</Text>
            </div>
            <TextInput
              placeholder="Search name, code, email or phone"
              value={search}
              onChange={(event) => { setSearch(event.currentTarget.value); setPage(1); }}
              w={{ base: '100%', sm: 300 }}
            />
          </Group>
          {loading && <Group justify="center" py="md"><Loader size="sm" /></Group>}
          {!loading && schools?.data.length === 0 && (
            <Text c="dimmed" p="lg">No registered schools found. Check the platform school query and database connection.</Text>
          )}
          {schools && schools.data.length > 0 && (
            <>
              <Table.ScrollContainer minWidth={850}>
                <Table verticalSpacing="sm" highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>School Name</Table.Th>
                      <Table.Th>Code</Table.Th>
                      <Table.Th>Students</Table.Th>
                      <Table.Th>Teachers</Table.Th>
                      <Table.Th>Users</Table.Th>
                      <Table.Th>Status</Table.Th>
                      <Table.Th>Registered</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {schools.data.map((school) => (
                      <Table.Tr key={school._id}>
                        <Table.Td>
                          <Anchor component={Link} to={`/platform/schools/${school._id}`} fw={650}>{school.name}</Anchor>
                          <Text size="xs" c="dimmed">{school.contactEmail || school.contactPhone || '—'}</Text>
                        </Table.Td>
                        <Table.Td><Badge variant="light" color="blue">{school.code}</Badge></Table.Td>
                        <Table.Td>{number(school.studentCount ?? 0)}</Table.Td>
                        <Table.Td>{number(school.teacherCount ?? 0)}</Table.Td>
                        <Table.Td>{number(school.userCount ?? 0)}</Table.Td>
                        <Table.Td><Badge color={school.isActive ? 'teal' : 'gray'}>{school.isActive ? 'Active' : 'Inactive'}</Badge></Table.Td>
                        <Table.Td>{school.createdAt ? new Date(school.createdAt).toLocaleDateString() : '—'}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
              {schools.pagination.totalPages > 1 && (
                <Group justify="flex-end" p="md">
                  <Pagination value={page} onChange={setPage} total={schools.pagination.totalPages} />
                </Group>
              )}
            </>
          )}
        </Card>
        <Text size="xs" c="dimmed" ta="center">
          EduTrack Platform Administration · School and user totals are read from the shared database. Financial metrics appear when subscription billing is configured.
        </Text>
      </Stack>
    </Container>
  );
}
