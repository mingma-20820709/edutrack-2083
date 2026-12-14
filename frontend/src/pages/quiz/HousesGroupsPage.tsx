import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import {
  Badge,
  Button,
  Card,
  Group,
  Modal,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Tabs,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import { IconCheck, IconPlus, IconShieldCheck, IconUsersGroup, IconX } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../../lib/api';
import { useAuth } from '../../lib/useAuth';
import type { CompetitionGroup, House, HouseRecommendation, Student } from '../../types';

type EventItem = { _id: string; name: string; type: string; scope?: string; participationMode?: string; groupCount?: number; membersPerGroup?: number; createdBy?: string };

function errMsg(err: unknown) {
  if (!axios.isAxiosError(err)) return 'Something went wrong';
  const msg = err.response?.data?.message;
  return Array.isArray(msg) ? msg.join(', ') : typeof msg === 'string' ? msg : err.message;
}

export function HousesGroupsPage() {
  const { user } = useAuth();
  const isAcademicStaff = ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator'].includes(
    user?.role || '',
  );
  const canReviewHouse = isAcademicStaff || user?.role === 'house_coordinator';
  const canRecommendHouse = isAcademicStaff || user?.role === 'teacher';
  const canManageGroups = isAcademicStaff || ['teacher', 'eca_coordinator', 'quiz_club_coach', 'quiz_coordinator', 'quiz_organizer'].includes(user?.role || '');

  const [houses, setHouses] = useState<House[]>([]);
  const [recommendations, setRecommendations] = useState<HouseRecommendation[]>([]);
  const [groups, setGroups] = useState<CompetitionGroup[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Recommend modal
  const [recOpen, setRecOpen] = useState(false);
  const [recStudentId, setRecStudentId] = useState<string | null>(null);
  const [recHouseId, setRecHouseId] = useState<string | null>(null);
  const [recNote, setRecNote] = useState('');

  // Create group modal
  const [groupOpen, setGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupCode, setGroupCode] = useState('');
  const [groupColor, setGroupColor] = useState('indigo');
  const [groupEventId, setGroupEventId] = useState<string | null>(null);
  const [groupMin, setGroupMin] = useState(1);
  const [groupMax, setGroupMax] = useState(8);
  const [groupSelectionMethod, setGroupSelectionMethod] = useState<'registration' | 'written_test' | 'teacher_selection'>('registration');
  const [groupTieBreaker, setGroupTieBreaker] = useState<'earliest_submission' | 'higher_accuracy' | 'manual'>('earliest_submission');
  const [groupMinMarks, setGroupMinMarks] = useState(0);
  const [groupAutoSelect, setGroupAutoSelect] = useState(true);

  // Apply / score modal for group
  const [activeGroup, setActiveGroup] = useState<CompetitionGroup | null>(null);
  const [applyStudentId, setApplyStudentId] = useState<string | null>(null);
  const [scoreInputs, setScoreInputs] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [hRes, rRes, gRes, sRes, eRes] = await Promise.all([
        api.get<House[]>('/houses'),
        api.get<HouseRecommendation[]>('/houses/recommendations').catch(() => ({ data: [] as HouseRecommendation[] })),
        api.get<CompetitionGroup[]>('/houses/groups').catch(() => ({ data: [] as CompetitionGroup[] })),
        api.get<{ data: Student[] }>('/students', { params: { page: 1, limit: 100, status: 'active' } }).catch(() => ({ data: { data: [] as Student[] } })),
        api.get<EventItem[]>('/events').catch(() => ({ data: [] as EventItem[] })),
      ]);
      setHouses(hRes.data);
      setRecommendations(rRes.data);
      setGroups(gRes.data);
      setStudents(sRes.data.data);
      setEvents(eRes.data);
    } catch (error) {
      notifications.show({ title: 'Could not load houses & groups', message: errMsg(error), color: 'red' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const submitRecommendation = async () => {
    if (!recStudentId || !recHouseId) return;
    try {
      await api.post('/houses/recommendations', {
        studentId: recStudentId,
        houseId: recHouseId,
        note: recNote.trim() || undefined,
      });
      setRecOpen(false);
      setRecStudentId(null);
      setRecHouseId(null);
      setRecNote('');
      await load();
      notifications.show({ title: 'House recommendation submitted', message: 'Sent to house coordinator for review.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Recommendation failed', message: errMsg(error), color: 'red' });
    }
  };

  const reviewRec = async (id: string, status: 'reviewed' | 'approved' | 'rejected') => {
    try {
      await api.patch(`/houses/recommendations/${id}/review`, { status });
      await load();
      notifications.show({ title: `Recommendation ${status}`, message: 'Recommendation status updated.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Review failed', message: errMsg(error), color: 'red' });
    }
  };

  const createGroup = async () => {
    if (!groupName.trim() || (user?.role === 'teacher' && !groupEventId)) return;
    try {
      await api.post('/houses/groups', {
        name: groupName.trim(),
        code: groupCode.trim() || undefined,
        color: groupColor,
        eventId: groupEventId || undefined,
        minMembers: groupMin,
        maxMembers: groupMax,
        selectionMethod: groupSelectionMethod,
        tieBreakerRule: groupTieBreaker,
        minQualifyingMarks: groupMinMarks,
        autoSelect: groupAutoSelect,
      });
      setGroupOpen(false);
      setGroupName('');
      setGroupCode('');
      setGroupMin(1);
      setGroupMax(8);
      setGroupEventId(null);
      await load();
      notifications.show({ title: 'Competition group created', message: 'Group is ready for applicants.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Could not create group', message: errMsg(error), color: 'red' });
    }
  };

  const applyStudentToGroup = async () => {
    if (!activeGroup || !applyStudentId) return;
    try {
      const { data } = await api.post<{ group: CompetitionGroup; needsSelection: boolean }>(
        `/houses/groups/${activeGroup._id}/apply`,
        { studentId: applyStudentId },
      );
      setActiveGroup(data.group);
      setApplyStudentId(null);
      await load();
      notifications.show({
        title: 'Applicant added',
        message: data.needsSelection ? 'Applicants exceed capacity — written selection test recommended.' : undefined,
        color: data.needsSelection ? 'yellow' : 'green',
      });
    } catch (error) {
      notifications.show({ title: 'Could not add applicant', message: errMsg(error), color: 'red' });
    }
  };

  const saveGroupScores = async () => {
    if (!activeGroup) return;
    const entries = activeGroup.applicants.map((a) => ({
      studentId: a.studentId,
      score: scoreInputs[a.studentId] ?? a.score ?? 0,
    }));
    try {
      const { data } = await api.post<CompetitionGroup>(`/houses/groups/${activeGroup._id}/score`, {
        entries,
        runAutoSelect: true,
      });
      setActiveGroup(data);
      await load();
      notifications.show({ title: 'Selection scores ranked & updated', message: 'Group roster updated.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Scoring failed', message: errMsg(error), color: 'red' });
    }
  };

  const finalizeGroupRoster = async () => {
    if (!activeGroup) return;
    try {
      const { data } = await api.post<CompetitionGroup>(`/houses/groups/${activeGroup._id}/finalize-selection`);
      setActiveGroup(data);
      await load();
      notifications.show({ title: 'Group roster finalized', message: 'Selected members and leadership are now confirmed.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Could not finalize roster', message: errMsg(error), color: 'red' });
    }
  };

  const decideApplicant = async (
    studentId: string,
    status: 'selected' | 'waitlisted' | 'rejected',
    leadership?: 'captain' | 'viceCaptain',
  ) => {
    if (!activeGroup) return;
    const applicant = activeGroup.applicants.find((item) => item.studentId === studentId);
    const leadershipPayload = leadership === 'captain'
      ? { isCaptain: !applicant?.isCaptain }
      : leadership === 'viceCaptain'
        ? { isViceCaptain: !applicant?.isViceCaptain }
        : {};
    try {
      const { data } = await api.patch<CompetitionGroup>(`/houses/groups/${activeGroup._id}/applicants/${studentId}`, { status, ...leadershipPayload });
      setActiveGroup(data);
      await load();
    } catch (error) {
      notifications.show({ title: 'Decision failed', message: errMsg(error), color: 'red' });
    }
  };

  if (loading) return <Text c="dimmed">Loading houses and groups…</Text>;

  return (
    <Stack gap="xl" className="quiz-page">
      <Group justify="space-between" align="flex-end">
        <div>
          <Text size="sm" c="dimmed" fw={600} mb={4}>QUIZ & EVENT MANAGEMENT</Text>
          <Title order={1}>Houses & Competition Groups</Title>
          <Text c="dimmed" mt={6}>
            {user?.role === 'house_coordinator'
              ? 'Review candidates assigned to your house, enter selection-round scores and select members by rank. Permanent houses cannot be created here.'
              : user?.role === 'teacher'
                ? 'Recommend eligible students from your class sections for their permanent houses. Competition groups are managed separately.'
                : 'Permanent school houses and temporary event-specific competition groups are managed separately.'}
          </Text>
        </div>
        <Group>
          {canRecommendHouse && (
            <Button variant="light" leftSection={<IconPlus size={16} />} onClick={() => setRecOpen(true)}>
              Recommend for house
            </Button>
          )}
          {canManageGroups && (
            <Button leftSection={<IconPlus size={16} />} onClick={() => setGroupOpen(true)}>
              Create competition group
            </Button>
          )}
        </Group>
      </Group>

      <Tabs defaultValue="houses">
        <Tabs.List mb="md">
          <Tabs.Tab value="houses" leftSection={<IconShieldCheck size={16} />}>Permanent Houses ({houses.length})</Tabs.Tab>
          <Tabs.Tab value="recommendations" leftSection={<IconCheck size={16} />}>
            House Recommendations ({recommendations.length})
          </Tabs.Tab>
          <Tabs.Tab value="groups" leftSection={<IconUsersGroup size={16} />}>
            Competition Groups ({groups.length})
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="houses">
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
            {houses.map((house) => (
              <Card key={house._id} withBorder radius="md" padding="lg">
                <Group justify="space-between" mb="xs">
                  <Title order={4}>{house.name}</Title>
                  <Badge color={house.color} size="lg">{house.studentCount ?? 0} members</Badge>
                </Group>
                <Text size="xs" c="dimmed">Code: {house.code || house.color.toUpperCase()}</Text>
                <Text size="xs" c="dimmed">Capacity: {house.minMembers ?? 0} – {house.maxMembers ?? 100} students</Text>
                <Text size="xs" c="dimmed" mt={4}>
                  Coordinator:{' '}
                  {typeof house.coordinatorId === 'object' && house.coordinatorId
                    ? house.coordinatorId.displayName || house.coordinatorId.username
                    : 'Unassigned'}
                </Text>
              </Card>
            ))}
          </SimpleGrid>
        </Tabs.Panel>

        <Tabs.Panel value="recommendations">
          <Card withBorder radius="md" padding="lg">
            {recommendations.length === 0 ? (
              <Text c="dimmed">No house recommendations yet. Class teachers can recommend students from their assigned class.</Text>
            ) : (
              <Table striped withTableBorder>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Student</Table.Th>
                    <Table.Th>Target House</Table.Th>
                    <Table.Th>Recommended By</Table.Th>
                    <Table.Th>Status</Table.Th>
                    {canReviewHouse && <Table.Th>Actions</Table.Th>}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {recommendations.map((rec) => {
                    const st = typeof rec.studentId === 'object' ? rec.studentId : null;
                    const hs = typeof rec.houseId === 'object' ? rec.houseId : null;
                    return (
                      <Table.Tr key={rec._id}>
                        <Table.Td>{st ? `${st.firstName} ${st.lastName} (${st.admissionNumber})` : 'Student'}</Table.Td>
                        <Table.Td><Badge color={hs?.color || 'gray'}>{hs?.name || 'House'}</Badge></Table.Td>
                        <Table.Td>{rec.recommendedBy?.displayName || rec.recommendedBy?.username || 'Teacher'}</Table.Td>
                        <Table.Td>
                          <Badge color={rec.status === 'approved' ? 'green' : rec.status === 'rejected' ? 'red' : 'yellow'}>
                            {rec.status}
                          </Badge>
                        </Table.Td>
                        {canReviewHouse && (
                          <Table.Td>
                            {rec.status === 'pending' || rec.status === 'reviewed' ? (
                              <Group gap="xs">
                                <Button size="xs" color="green" variant="light" leftSection={<IconCheck size={14} />} onClick={() => void reviewRec(rec._id, 'approved')}>
                                  Approve
                                </Button>
                                <Button size="xs" color="red" variant="subtle" leftSection={<IconX size={14} />} onClick={() => void reviewRec(rec._id, 'rejected')}>
                                  Reject
                                </Button>
                              </Group>
                            ) : (
                              '—'
                            )}
                          </Table.Td>
                        )}
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            )}
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="groups">
          {groups.length === 0 ? (
            <Card withBorder radius="md" padding="xl">
              <Text ta="center" c="dimmed">No competition groups yet. Create Group A, B, C, or D for an event.</Text>
            </Card>
          ) : (
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              {groups.map((g) => {
                const selectedCount = g.applicants.filter((a) => a.status === 'selected').length;
                const needsSelection = g.applicants.length > g.maxMembers;
                return (
                  <Card key={g._id} withBorder radius="md" padding="lg">
                    <Group justify="space-between">
                      <div>
                        <Group gap="xs">
                          <Title order={4}>{g.name}</Title>
                          {g.code && <Badge size="xs" variant="outline">{g.code}</Badge>}
                        </Group>
                        <Text size="xs" c="dimmed" mt={4}>
                          Selection: {g.selectionMethod.replaceAll('_', ' ')} · Tie-breaker: {g.tieBreakerRule.replaceAll('_', ' ')}
                        </Text>
                      </div>
                      <Badge color={needsSelection ? 'yellow' : 'indigo'}>
                        {selectedCount} / {g.maxMembers} selected ({g.applicants.length} applied)
                      </Badge>
                    </Group>
                    {typeof g.eventId === 'object' && g.eventId && (
                      <Text size="xs" c="indigo" mt="xs">Event: {g.eventId.name}</Text>
                    )}
                    {canManageGroups && (
                      <Group justify="flex-end" mt="md">
                        <Button
                          size="xs"
                          variant="light"
                          onClick={() => {
                          setActiveGroup(g);
                          const init: Record<string, number> = {};
                          g.applicants.forEach((a) => {
                            init[a.studentId] = a.score ?? 0;
                          });
                          setScoreInputs(init);
                        }}
                      >
                          Manage applicants & selection
                        </Button>
                      </Group>
                    )}
                  </Card>
                );
              })}
            </SimpleGrid>
          )}
        </Tabs.Panel>
      </Tabs>

      <Modal opened={recOpen} onClose={() => setRecOpen(false)} title="Recommend student for permanent house" centered>
        <Stack>
          <Select
            label="Student"
            searchable
            data={students.map((s) => ({
              value: s._id,
              label: `${s.firstName} ${s.lastName} (${s.admissionNumber})`,
            }))}
            value={recStudentId}
            onChange={setRecStudentId}
          />
          <Select
            label="House"
            data={houses.map((h) => ({ value: h._id, label: h.name }))}
            value={recHouseId}
            onChange={setRecHouseId}
          />
          <Textarea label="Recommendation note (optional)" value={recNote} onChange={(e) => setRecNote(e.currentTarget.value)} />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setRecOpen(false)}>Cancel</Button>
            <Button onClick={() => void submitRecommendation()} disabled={!recStudentId || !recHouseId}>Submit</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={groupOpen} onClose={() => setGroupOpen(false)} title="Create competition group" size="lg" centered>
        <Stack>
          <Group grow>
            <TextInput label="Group name" required placeholder="e.g. Group A" value={groupName} onChange={(e) => setGroupName(e.currentTarget.value)} />
            <TextInput label="Code (optional)" placeholder="GRP-A" value={groupCode} onChange={(e) => setGroupCode(e.currentTarget.value)} />
            <Select label="Color" data={['indigo', 'teal', 'orange', 'grape', 'blue', 'red']} value={groupColor} onChange={(v) => v && setGroupColor(v)} />
          </Group>
          <Group grow>
            <Select
              label={user?.role === 'teacher' ? 'Assigned period-wise event' : 'Link to event (optional)'}
              placeholder={user?.role === 'teacher' ? 'Choose your group event' : 'Create a reusable group or link an event'}
              clearable={user?.role !== 'teacher'}
              data={events.filter((event) => event.participationMode === 'group' && (user?.role !== 'teacher' || (event.scope === 'period' && event.createdBy === user?._id))).map((event) => ({ value: event._id, label: `${event.name} · ${event.scope || 'school'} · ${event.groupCount || 0} groups` }))}
              value={groupEventId}
              onChange={setGroupEventId}
              required={user?.role === 'teacher'}
            />
            <NumberInput label="Max members" min={1} max={100} value={groupMax} onChange={(v) => setGroupMax(Number(v) || 8)} />
          </Group>
          <Group grow>
            <NumberInput label="Minimum members" min={1} max={100} value={groupMin} onChange={(v) => setGroupMin(Number(v) || 1)} />
            <Select
              label="Selection method"
              value={groupSelectionMethod}
              onChange={(v) => v && setGroupSelectionMethod(v as 'registration' | 'written_test' | 'teacher_selection')}
              data={[
                { value: 'registration', label: 'Direct registration' },
                { value: 'written_test', label: 'Written selection test' },
                { value: 'teacher_selection', label: 'Teacher selection' },
              ]}
            />
            <Select
              label="Tie-breaker rule"
              value={groupTieBreaker}
              onChange={(v) => v && setGroupTieBreaker(v as 'earliest_submission' | 'higher_accuracy' | 'manual')}
              data={[
                { value: 'earliest_submission', label: 'Earliest submission' },
                { value: 'higher_accuracy', label: 'Higher accuracy' },
                { value: 'manual', label: 'Manual organizer decision' },
              ]}
            />
            <NumberInput label="Min qualifying marks" min={0} value={groupMinMarks} onChange={(v) => setGroupMinMarks(Number(v) || 0)} />
          </Group>
          <Switch label="Auto-select top scoring applicants up to capacity" checked={groupAutoSelect} onChange={(e) => setGroupAutoSelect(e.currentTarget.checked)} />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setGroupOpen(false)}>Cancel</Button>
            <Button onClick={() => void createGroup()} disabled={!groupName.trim() || groupMin > groupMax || (user?.role === 'teacher' && !groupEventId)}>Create group</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={activeGroup !== null}
        onClose={() => setActiveGroup(null)}
        title={activeGroup ? `${activeGroup.name} · Selection & Roster` : ''}
        size="xl"
        centered
      >
        {activeGroup && (
          <Stack gap="md">
            <Group align="flex-end">
              <Select
                style={{ flex: 1 }}
                label="Register student applicant"
                placeholder="Search active students"
                searchable
                data={students.map((s) => ({
                  value: s._id,
                  label: `${s.firstName} ${s.lastName} (${s.admissionNumber})`,
                }))}
                value={applyStudentId}
                onChange={setApplyStudentId}
              />
              <Button onClick={() => void applyStudentToGroup()} disabled={!applyStudentId}>Apply</Button>
            </Group>

            <Card withBorder radius="md" padding="sm">
              <Group justify="space-between" wrap="wrap">
                <div>
                  <Text fw={700}>{activeGroup.applicants.length} candidates</Text>
                  <Text size="xs" c="dimmed">Enter each selection-round score, then rank candidates to fill available places.</Text>
                </div>
                <Group gap="xs">
                  <Badge color="green" variant="light">
                    {activeGroup.applicants.filter((a) => a.status === 'selected').length} selected
                  </Badge>
                  <Badge color="yellow" variant="light">
                    {Math.max(0, activeGroup.maxMembers - activeGroup.applicants.filter((a) => a.status === 'selected').length)} seats remaining
                  </Badge>
                  <Badge color="gray" variant="light">Limit: {activeGroup.maxMembers}</Badge>
                </Group>
              </Group>
            </Card>

            <Table.ScrollContainer minWidth={720}>
            <Table striped withTableBorder>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Rank</Table.Th>
                  <Table.Th>Student</Table.Th>
                  <Table.Th>Selection Score</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Leadership</Table.Th>
                  <Table.Th>Decision</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {activeGroup.applicants.map((a) => (
                  <Table.Tr key={a.studentId}>
                    <Table.Td>{a.rank ?? '—'}</Table.Td>
                    <Table.Td>
                      <Text size="sm" fw={500}>{a.studentName}</Text>
                      {a.className && <Text size="xs" c="dimmed">{a.className}</Text>}
                    </Table.Td>
                    <Table.Td>
                      <NumberInput
                        size="xs"
                        w={90}
                        min={0}
                        value={scoreInputs[a.studentId] ?? a.score ?? 0}
                        onChange={(v) => setScoreInputs((prev) => ({ ...prev, [a.studentId]: Number(v) || 0 }))}
                      />
                    </Table.Td>
                    <Table.Td>
                      <Badge color={a.status === 'selected' ? 'green' : a.status === 'waitlisted' ? 'yellow' : a.status === 'rejected' ? 'red' : 'gray'}>
                        {a.status}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      {a.status === 'selected' ? (
                        <Group gap={4} wrap="nowrap">
                          <Button size="xs" variant={a.isCaptain ? 'filled' : 'light'} color="indigo" onClick={() => void decideApplicant(a.studentId, 'selected', 'captain')}>Captain</Button>
                          <Button size="xs" variant={a.isViceCaptain ? 'filled' : 'light'} color="violet" onClick={() => void decideApplicant(a.studentId, 'selected', 'viceCaptain')}>Vice</Button>
                        </Group>
                      ) : <Text size="xs" c="dimmed">Select first</Text>}
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs" wrap="nowrap">
                        <Button size="xs" variant="light" color="green" onClick={() => void decideApplicant(a.studentId, 'selected')}>Select</Button>
                        <Button size="xs" variant="subtle" color="yellow" onClick={() => void decideApplicant(a.studentId, 'waitlisted')}>Waitlist</Button>
                        <Button size="xs" variant="subtle" color="red" onClick={() => void decideApplicant(a.studentId, 'rejected')}>Reject</Button>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
            </Table.ScrollContainer>

            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                Roster: {activeGroup.minMembers}–{activeGroup.maxMembers} members · Minimum qualifying score: {activeGroup.minQualifyingMarks}
              </Text>
              <Group gap="xs">
                <Button variant="light" onClick={() => void saveGroupScores()} disabled={activeGroup.applicants.length === 0}>
                  Rank scores & select top {activeGroup.maxMembers}
                </Button>
                <Button
                  onClick={() => void finalizeGroupRoster()}
                  disabled={activeGroup.applicants.filter((applicant) => applicant.status === 'selected').length < activeGroup.minMembers}
                >
                  Finalize group roster
                </Button>
              </Group>
            </Group>
          </Stack>
        )}
      </Modal>
    </Stack>
  );
}
