import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Badge,
  Button,
  Card,
  Grid,
  Group,
  Modal,
  MultiSelect,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import { DateTimePicker } from '@mantine/dates';
import { IconCalendarEvent, IconPlus, IconTrophy } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';

type Participant = {
  name: string;
  type: string;
  score: number;
  status: string;
  groupNumber?: number;
  isCaptain?: boolean;
  timetableSlot?: TeacherSlot;
  recommendedBy?: { displayName?: string; username?: string } | string;
  houseId?: { _id: string; name: string; color: string } | string;
};
type HouseChoice = { _id: string; name: string; color: string; coordinatorId?: string | { _id: string } | null };
type CompetitionGroupApplicant = {
  studentId: string | { _id: string };
  studentName: string;
  className?: string;
  status: 'applied' | 'selected' | 'waitlisted' | 'rejected';
  score?: number;
  isCaptain?: boolean;
};
type CompetitionGroupChoice = {
  _id: string;
  name: string;
  code?: string;
  eventId?: string | null | { _id: string };
  isActive?: boolean;
  maxMembers?: number;
  captainId?: string | { _id: string };
  applicants?: CompetitionGroupApplicant[];
};
type RosterStudent = {
  _id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  admissionNumber: string;
  currentClassId?: { className: string; section: string } | string | null;
};
type RosterClass = {
  _id: string;
  className: string;
  section: string;
  academicYear: string;
  classTeacherId?: string | { _id: string } | null;
};
type StaffUser = { _id: string; displayName?: string; username?: string; role: string };
type Round = { name: string; status: string; scheduledAt?: string; quizId?: string };
type TeacherSlot = {
  classId: string;
  className: string;
  section: string;
  academicYearId: string;
  sessionType: string;
  subjectId: string;
  subjectName: string;
  periodId: string;
  periodNumber: number;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
};
type QuizEvent = {
  _id: string;
  name: string;
  description?: string;
  type: string;
  subject: string;
  classRange: string;
  competitionCategory?: string;
  timetableSlot?: TeacherSlot;
  difficulty: string;
  questionCount: number;
  scheduledAt: string;
  status: string;
  capacity: number;
  groupCount: number;
  membersPerGroup: number;
  groupSetupMode?: 'select_existing' | 'create_new' | 'configure_later';
  groupIds?: string[] | CompetitionGroupChoice[];
  houseIds?: string[] | HouseChoice[];
  applicationsOpen: boolean;
  organizerIds?: Array<StaffUser | string>;
  participants: Participant[];
  rounds: Round[];
};
type EventForm = Pick<
  QuizEvent,
  'name' | 'description' | 'type' | 'subject' | 'classRange' | 'difficulty' | 'questionCount' | 'groupCount' | 'membersPerGroup'
> & {
  scheduledAt: Date | string | null;
  timetableSlot: TeacherSlot | null;
  organizerIds: string[];
  groupSetupMode: 'select_existing' | 'create_new' | 'configure_later';
  groupIds: string[];
  newGroupNames: string[];
  houseIds: string[];
};

const blank: EventForm = {
  name: '',
  description: '',
  type: 'school',
  subject: '',
  classRange: '4-10',
  difficulty: 'mixed',
  questionCount: 20,
  scheduledAt: null,
  groupCount: 4,
  membersPerGroup: 4,
  timetableSlot: null,
  organizerIds: [],
  groupSetupMode: 'configure_later',
  groupIds: [],
  newGroupNames: [],
  houseIds: [],
};

const eventTypes = [
  { value: 'classroom', label: 'Classroom quiz' },
  { value: 'house', label: 'House competition' },
  { value: 'group', label: 'Group competition' },
  { value: 'teacher', label: 'Teacher competition' },
  { value: 'school', label: 'School wide' },
  { value: 'inter_school', label: 'Inter-school' },
];

const pretty = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) return 'Something went wrong.';
  const message = error.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : typeof message === 'string' ? message : error.message;
}

export function EventsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<QuizEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [opened, setOpened] = useState(false);
  const [saving, setSaving] = useState(false);
  const [teacherSlots, setTeacherSlots] = useState<TeacherSlot[]>([]);
  const [staffOptions, setStaffOptions] = useState<StaffUser[]>([]);
  const [form, setForm] = useState<EventForm>(blank);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [participantEvent, setParticipantEvent] = useState<QuizEvent | null>(null);
  const [participantType, setParticipantType] = useState('student');
  const [studentId, setStudentId] = useState<string | null>(null);
  const [participantName, setParticipantName] = useState('');
  const [participantHouseId, setParticipantHouseId] = useState<string | null>(null);
  const [participantGroupId, setParticipantGroupId] = useState<string | null>(null);
  const [recommendationSource, setRecommendationSource] = useState<'class' | 'house'>('class');
  const [recommendationHouseId, setRecommendationHouseId] = useState<string | null>(null);
  const [students, setStudents] = useState<RosterStudent[]>([]);
  const [houses, setHouses] = useState<HouseChoice[]>([]);
  const [competitionGroups, setCompetitionGroups] = useState<CompetitionGroupChoice[]>([]);
  const [newGroupNamesText, setNewGroupNamesText] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [classes, setClasses] = useState<RosterClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [participantDay, setParticipantDay] = useState<string | null>(null);
  const [participantSlotKey, setParticipantSlotKey] = useState<string | null>(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [savingParticipant, setSavingParticipant] = useState(false);

  const canOrganize = !['student', 'parent', 'house_coordinator'].includes(user?.role || '');

  const load = useCallback(async () => {
    try {
      const [eventsRes, housesRes, groupsRes] = await Promise.all([
        api.get<QuizEvent[]>('/events'),
        api.get<HouseChoice[]>('/houses').catch(() => ({ data: [] as HouseChoice[] })),
        api.get<CompetitionGroupChoice[]>('/houses/groups').catch(() => ({ data: [] as CompetitionGroupChoice[] })),
      ]);
      setEvents(eventsRes.data);
      setHouses(housesRes.data);
      setCompetitionGroups(groupsRes.data);
    } catch (error) {
      notifications.show({ title: 'Could not load events', message: errorMessage(error), color: 'red' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  useEffect(() => {
    if (!['admin', 'academic_coordinator', 'academic_head', 'principal'].includes(user?.role || '')) return;
    api
      .get<{ data: StaffUser[] }>('/users', { params: { page: 1, limit: 100, isActive: true } })
      .then(({ data }) => {
        setStaffOptions(data.data.filter((u) => !['student', 'parent'].includes(u.role)));
      })
      .catch(() => {});
  }, [user?.role]);

  useEffect(() => {
    if (user?.role !== 'teacher') return;
    type TimetableResponse = {
      schedules: Array<{
        classId: { _id: string; className: string; section: string } | string;
        academicYearId: { _id: string } | string;
        sessionType: string;
        entries: Array<{
          dayOfWeek: string;
          periodId: { _id: string; periodNumber: number; startTime: string; endTime: string } | string;
          subjectId: { _id: string; name: string } | string;
        }>;
      }>;
    };
    api
      .get<TimetableResponse>('/academic-management/my-timetable')
      .then(({ data }) =>
        setTeacherSlots(
          data.schedules.flatMap((schedule) => {
            const classRef = schedule.classId;
            const yearRef = schedule.academicYearId;
            if (typeof classRef === 'string' || typeof yearRef === 'string') return [];
            return schedule.entries.flatMap((entry) => {
              const periodRef = entry.periodId;
              const subjectRef = entry.subjectId;
              if (typeof periodRef === 'string' || typeof subjectRef === 'string') return [];
              return [
                {
                  classId: classRef._id,
                  className: classRef.className,
                  section: classRef.section,
                  academicYearId: yearRef._id,
                  sessionType: schedule.sessionType,
                  subjectId: subjectRef._id,
                  subjectName: subjectRef.name,
                  periodId: periodRef._id,
                  periodNumber: periodRef.periodNumber,
                  dayOfWeek: entry.dayOfWeek,
                  startTime: periodRef.startTime,
                  endTime: periodRef.endTime,
                },
              ];
            });
          }),
        ),
      )
      .catch((error: unknown) =>
        notifications.show({ title: 'Could not load your timetable', message: errorMessage(error), color: 'red' }),
      );
  }, [user?.role]);

  const create = async () => {
    if (!form.scheduledAt) {
      return notifications.show({ title: 'Choose a date', message: 'Set when the event will take place.', color: 'yellow' });
    }
    if (form.type === 'group' && form.groupSetupMode === 'select_existing' && form.groupIds.length === 0) {
      return notifications.show({ title: 'Select existing groups', message: 'Choose at least one existing competition group.', color: 'yellow' });
    }
    if (form.type === 'group' && form.groupSetupMode === 'create_new' && form.newGroupNames.length === 0) {
      return notifications.show({ title: 'Enter group names', message: 'Add at least one new competition group name.', color: 'yellow' });
    }
    if (form.type === 'classroom' && !form.timetableSlot) {
      return notifications.show({
        title: 'Choose a lesson period',
        message: 'Classroom quizzes must be linked to one of your assigned subjects and periods.',
        color: 'yellow',
      });
    }
    setSaving(true);
    try {
      await api.post('/events', {
        ...form,
        groupIds: form.type === 'group' && form.groupSetupMode === 'select_existing' ? form.groupIds : undefined,
        newGroupNames: form.type === 'group' && form.groupSetupMode === 'create_new' ? form.newGroupNames : undefined,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
      });
      setOpened(false);
      setForm(blank);
      setNewGroupNamesText('');
      await load();
      notifications.show({ title: 'Event created', message: 'Your event is ready to organize.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Could not create event', message: errorMessage(error), color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const patchEvent = async (event: QuizEvent, patch: Record<string, unknown>) => {
    try {
      await api.patch(`/events/${event._id}`, patch);
      await load();
    } catch (error) {
      notifications.show({ title: 'Update failed', message: errorMessage(error), color: 'red' });
    }
  };

  const createGroupForEvent = async (event: QuizEvent) => {
    const name = window.prompt(`New group name (maximum ${event.groupCount} groups)`);
    if (!name?.trim()) return;
    try {
      await api.post(`/events/${event._id}/groups`, {
        name: name.trim(),
        maxMembers: event.membersPerGroup,
        selectionMethod: 'teacher_selection',
        autoSelect: false,
      });
      await load();
      notifications.show({ title: 'Competition group created', message: `${name.trim()} is ready for student recommendations.`, color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Could not create group', message: errorMessage(error), color: 'red' });
    }
  };

  const addRound = async (event: QuizEvent) => {
    const name = window.prompt('Round name (for example, Semifinal)');
    if (!name?.trim()) return;
    try {
      await api.post(`/events/${event._id}/rounds`, { name: name.trim() });
      await load();
    } catch (error) {
      notifications.show({ title: 'Could not add round', message: errorMessage(error), color: 'red' });
    }
  };

  const randomizeEventGroups = async (event: QuizEvent) => {
    try {
      await api.post(`/events/${event._id}/randomize-groups`);
      await load();
      notifications.show({ title: 'Teams assigned', message: 'Selected participants have been assigned into competition groups.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Could not assign teams', message: errorMessage(error), color: 'red' });
    }
  };

  const searchStudents = async (
    search: string,
    classId = selectedClassId || undefined,
    houseId = recommendationHouseId || undefined,
    source = recommendationSource,
  ) => {
    setLoadingStudents(true);
    try {
      const { data } = await api.get<{ data: RosterStudent[] }>('/students', {
        params: {
          page: 1,
          limit: 100,
          status: 'active',
          search: search || undefined,
          currentClassId: source === 'class' ? classId : undefined,
          houseId: source === 'house' ? houseId : undefined,
          sortBy: 'firstName',
          sortOrder: 'asc',
        },
      });
      setStudents(data.data);
    } catch (error) {
      notifications.show({ title: 'Could not load student roster', message: errorMessage(error), color: 'red' });
    } finally {
      setLoadingStudents(false);
    }
  };

  const openAddParticipant = async (event: QuizEvent) => {
    setParticipantEvent(event);
    setParticipantType('student');
    setStudentId(null);
    setParticipantName('');
    setParticipantHouseId(null);
    const existingGroup = (event.groupIds ?? []).find((group) => typeof group !== 'string') as CompetitionGroupChoice | undefined;
    setParticipantGroupId(existingGroup?._id ?? null);
    setStudentSearch('');
    setSelectedClassId(null);
    const defaultSource: 'class' | 'house' =
      user?.role === 'house_coordinator' || (event.type === 'house' && user?.role !== 'teacher') ? 'house' : 'class';
    setRecommendationSource(defaultSource);
    setRecommendationHouseId(null);
    let initialClassId: string | undefined;
    const eventYearId = event.timetableSlot?.academicYearId;
    const availableTeacherSlots = teacherSlots
      .map((slot, index) => ({ slot, index }))
      .filter(({ slot }) => !eventYearId || slot.academicYearId === eventYearId);
    if (user?.role === 'teacher' && event.type === 'classroom') {
      const initial = availableTeacherSlots.find(({ slot }) =>
        event.timetableSlot && slot.classId === event.timetableSlot.classId
        && slot.periodId === event.timetableSlot.periodId
        && slot.dayOfWeek === event.timetableSlot.dayOfWeek,
      ) ?? availableTeacherSlots[0];
      if (initial) {
        setParticipantDay(initial.slot.dayOfWeek);
        setParticipantSlotKey(String(initial.index));
        initialClassId = initial.slot.classId;
        setSelectedClassId(initialClassId);
      }
    }

    if (user?.role !== 'house_coordinator' && (event.type !== 'house' || user?.role === 'teacher')) {
      try {
        const { data } = await api.get<{ data: RosterClass[] }>('/classes', { params: { page: 1, limit: 100, isActive: true } });
        const availableClasses =
          user?.role === 'teacher'
            ? data.data.filter(
                (schoolClass) =>
                  (typeof schoolClass.classTeacherId === 'string' ? schoolClass.classTeacherId : schoolClass.classTeacherId?._id) ===
                  user._id,
              )
            : data.data;
        setClasses(availableClasses);
        if (user?.role !== 'teacher' || event.type !== 'classroom') {
          if (availableClasses.length === 1) {
            initialClassId = availableClasses[0]._id;
            setSelectedClassId(initialClassId);
          }
        }
      } catch (error) {
        notifications.show({ title: 'Could not load class sections', message: errorMessage(error), color: 'red' });
      }
    }

    try {
      const { data } = await api.get<HouseChoice[]>('/houses');
      setHouses(data);
      const eligibleHouses =
        user?.role === 'house_coordinator'
          ? data.filter(
              (house) => (typeof house.coordinatorId === 'string' ? house.coordinatorId : house.coordinatorId?._id) === user._id,
            )
          : data;
      const initialHouseId = eligibleHouses.length === 1 ? eligibleHouses[0]._id : undefined;
      if (initialHouseId) setRecommendationHouseId(initialHouseId);
      await searchStudents('', initialClassId, initialHouseId, defaultSource);
    } catch (error) {
      notifications.show({ title: 'Could not load houses', message: errorMessage(error), color: 'red' });
    }
  };

  const saveParticipant = async () => {
    if (!participantEvent) return;
    const student = students.find((item) => item._id === studentId);
    const house = houses.find((item) => item._id === participantHouseId);
    const name =
      participantType === 'student'
        ? [student?.firstName, student?.middleName, student?.lastName].filter(Boolean).join(' ')
        : participantType === 'house'
          ? house?.name || ''
          : participantName.trim();
    if (!name) {
      return notifications.show({ title: 'Choose a student or enter a name', message: 'A participant name is required.', color: 'yellow' });
    }
    if (participantEvent.type === 'group' && (!student || !participantGroupId)) {
      return notifications.show({ title: 'Choose a group and student', message: 'Select a competition group and a student to recommend.', color: 'yellow' });
    }
    setSavingParticipant(true);
    try {
      if (participantEvent.type === 'group' && student && participantGroupId) {
        await api.post(`/houses/groups/${participantGroupId}/apply`, { studentId: student._id });
        setParticipantEvent(null);
        await load();
        notifications.show({ title: 'Student recommended', message: `${name} was recommended to the selected competition group.`, color: 'green' });
        return;
      }
      await api.post(`/events/${participantEvent._id}/participants`, {
        name,
        type: participantType,
        ...(participantType === 'student' && student ? { studentId: student._id } : {}),
        ...(participantType === 'house' && house ? { houseId: house._id } : {}),
        ...(user?.role === 'teacher' && participantEvent.type === 'classroom' && participantSlotKey !== null && teacherSlots[Number(participantSlotKey)]
          ? { timetableSlot: teacherSlots[Number(participantSlotKey)] }
          : {}),
      });
      setParticipantEvent(null);
      await load();
      notifications.show({ title: 'Participant added', message: `${name} has been added to ${participantEvent.name}.`, color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Could not register participant', message: errorMessage(error), color: 'red' });
    } finally {
      setSavingParticipant(false);
    }
  };

  const updateGroupApplicant = async (
    groupId: string,
    studentId: string,
    patch: { status: 'selected' | 'rejected'; isCaptain?: boolean },
  ) => {
    try {
      await api.patch(`/houses/groups/${groupId}/applicants/${studentId}`, patch);
      await load();
    } catch (error) {
      notifications.show({ title: 'Group member update failed', message: errorMessage(error), color: 'red' });
    }
  };

  const autoSelectGroupApplicants = async (group: CompetitionGroupChoice) => {
    try {
      await api.post(`/houses/groups/${group._id}/finalize-selection`);
      await load();
      notifications.show({ title: 'Group selection complete', message: `Recommended students processed for ${group.name}.`, color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Automatic group selection failed', message: errorMessage(error), color: 'red' });
    }
  };

  const updateParticipantStatus = async (eventId: string, idx: number, status: string) => {
    try {
      await api.patch(`/events/${eventId}/participants/${idx}`, { status });
      await load();
    } catch (error) {
      notifications.show({ title: 'Status update failed', message: errorMessage(error), color: 'red' });
    }
  };

  const active = events.filter((event) => ['upcoming', 'live'].includes(event.status)).length;
  const registrations = events.reduce(
    (total, event) => total + event.participants.filter((person) => person.status !== 'withdrawn').length,
    0,
  );

  return (
    <Stack gap="xl">
      <Group justify="space-between" align="flex-end">
        <div>
          <Text size="sm" c="dimmed" fw={600} mb={4}>COMPETITIONS & ACTIVITIES</Text>
          <Title order={1}>Quiz events</Title>
          <Text c="dimmed" mt={6}>Plan school competitions, rounds, organizers, and participant fixtures in one place.</Text>
        </div>
        {canOrganize && (
          <Button
            leftSection={<IconPlus size={17} />}
            onClick={() => {
              setForm({ ...blank, type: user?.role === 'teacher' ? 'classroom' : 'school' });
              setNewGroupNamesText('');
              setOpened(true);
            }}
          >
            Create event
          </Button>
        )}
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <Card withBorder radius="md" padding="lg">
          <Text size="sm" c="dimmed">All events</Text>
          <Title order={2} mt={4}>{events.length}</Title>
        </Card>
        <Card withBorder radius="md" padding="lg">
          <Text size="sm" c="dimmed">Upcoming & live</Text>
          <Title order={2} mt={4}>{active}</Title>
        </Card>
        <Card withBorder radius="md" padding="lg">
          <Text size="sm" c="dimmed">Registered participants</Text>
          <Title order={2} mt={4}>{registrations}</Title>
        </Card>
      </SimpleGrid>

      {loading ? (
        <Text c="dimmed">Loading events…</Text>
      ) : events.length === 0 ? (
        <Card withBorder radius="md" padding="xl">
          <Stack align="center" py="xl">
            <IconCalendarEvent size={38} color="var(--mantine-color-indigo-5)" />
            <Title order={3}>Your event calendar starts here</Title>
            <Text c="dimmed" ta="center">
              Create a quiz event, add participants, plan its preliminary/semifinal/final rounds, and launch quizzes per round.
            </Text>
            {canOrganize && (
              <Button
                onClick={() => {
                  setForm({ ...blank, type: user?.role === 'teacher' ? 'classroom' : 'school' });
                  setNewGroupNamesText('');
                  setOpened(true);
                }}
              >
                Create your first event
              </Button>
            )}
          </Stack>
        </Card>
      ) : (
        <Stack gap="md">
          {events.map((event) => {
            const ranked = [...event.participants]
              .map((person, originalIndex) => ({ ...person, originalIndex }))
              .filter((person) => person.status !== 'withdrawn')
              .sort((a, b) => b.score - a.score);

            const eventGroups = (event.groupIds ?? []).filter(
              (group): group is CompetitionGroupChoice => typeof group !== 'string',
            );

            const houseStandings = houses
              .map((house) => {
                const members = event.participants.filter((person) => {
                  const hId = typeof person.houseId === 'string' ? person.houseId : person.houseId?._id;
                  return person.status === 'selected' && hId === house._id;
                });
                return { house, members, score: members.reduce((total, member) => total + member.score, 0) };
              })
              .filter((standing) => standing.members.length > 0)
              .sort((a, b) => b.score - a.score);

            return (
              <Card key={event._id} withBorder radius="md" padding="lg">
                <Grid align="center">
                  <Grid.Col span={{ base: 12, md: 7 }}>
                    <Group gap="sm">
                      <Title order={3}>{event.name}</Title>
                      <Badge variant="light" color={event.status === 'live' ? 'green' : event.status === 'completed' ? 'gray' : 'indigo'}>
                        {pretty(event.status)}
                      </Badge>
                    </Group>
                    <Text c="dimmed" size="sm" mt={6}>
                      {pretty(event.type)} · {event.subject} · Classes {event.classRange}
                    </Text>
                    <Text c="dimmed" size="sm">
                      {new Date(event.scheduledAt).toLocaleString()} · {event.questionCount} questions · {pretty(event.difficulty)}
                    </Text>
                    {event.timetableSlot && (
                      <Text size="sm" c="indigo" mt={4}>
                        {event.timetableSlot.subjectName} · {event.timetableSlot.className} {event.timetableSlot.section} ·{' '}
                        {event.timetableSlot.dayOfWeek}, Period {event.timetableSlot.periodNumber} ({event.timetableSlot.startTime}–
                        {event.timetableSlot.endTime})
                      </Text>
                    )}
                    <Text c="dimmed" size="sm">
                      {event.groupCount} groups · up to {event.membersPerGroup} members each
                    </Text>
                    {event.type === 'house' && event.houseIds?.length ? (
                      <Text size="sm" c="dimmed">
                        Selected houses: {event.houseIds.map((house) => typeof house === 'string'
                          ? houses.find((item) => item._id === house)?.name || house
                          : house.name).join(', ')}
                      </Text>
                    ) : null}
                    {event.description && <Text size="sm" mt="xs">{event.description}</Text>}
                  </Grid.Col>
                  <Grid.Col span={{ base: 12, md: 5 }}>
                    <Group justify="flex-end" wrap="wrap">
                      <Button variant="light" size="sm" onClick={() => setExpanded(expanded === event._id ? null : event._id)}>
                        {expanded === event._id ? 'Hide details' : 'Manage event'}
                      </Button>
                      <Button
                        variant="subtle"
                        size="sm"
                        leftSection={<IconTrophy size={15} />}
                        onClick={() => navigate(`/quiz/manage?eventId=${event._id}`)}
                      >
                        Quizzes
                      </Button>
                      {canOrganize && (
                        <Select
                          aria-label="Event status"
                          w={140}
                          size="sm"
                          value={event.status}
                          data={['upcoming', 'live', 'completed', 'cancelled'].map((value) => ({ value, label: pretty(value) }))}
                          onChange={(status) => status && void patchEvent(event, { status })}
                        />
                      )}
                    </Group>
                  </Grid.Col>
                </Grid>

                {expanded === event._id && (
                  <Stack mt="lg" pt="md" style={{ borderTop: '1px solid var(--mantine-color-default-border)' }} gap="md">
                    <Group justify="space-between">
                      <Group>
                        <Text fw={700}>Rounds</Text>
                        <Badge variant="light">{event.rounds.length}</Badge>
                      </Group>
                      {canOrganize && (
                        <Button size="xs" variant="light" leftSection={<IconPlus size={14} />} onClick={() => void addRound(event)}>
                          Add round
                        </Button>
                      )}
                    </Group>
                    <Group gap="xs">
                      {event.rounds.map((round, index) => (
                        <Group key={`${round.name}-${index}`} gap={5}>
                          <Badge size="lg" variant={round.status === 'completed' ? 'filled' : 'light'}>
                            {round.name}
                          </Badge>
                          {canOrganize && (
                            <Select
                              aria-label={`Status for ${round.name}`}
                              size="xs"
                              w={125}
                              value={round.status}
                              data={['scheduled', 'live', 'completed']}
                              onChange={(status) =>
                                status &&
                                void api
                                  .patch(`/events/${event._id}/rounds/${index}`, { status })
                                  .then(load)
                                  .catch((error: unknown) =>
                                    notifications.show({ title: 'Round update failed', message: errorMessage(error), color: 'red' }),
                                  )
                              }
                            />
                          )}
                        </Group>
                      ))}
                    </Group>

                    {event.type === 'house' && houseStandings.length > 0 && (
                      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
                        {houseStandings.map(({ house, members, score }, index) => (
                          <Card key={house._id} withBorder radius="md" padding="sm">
                            <Group justify="space-between">
                              <Text fw={700}>
                                {index + 1}. {house.name}
                              </Text>
                              <Badge color={house.color}>{score} pts</Badge>
                            </Group>
                            <Text size="xs" c="dimmed">{members.length} selected members</Text>
                          </Card>
                        ))}
                      </SimpleGrid>
                    )}

                    <Group justify="space-between" mt="xs">
                      <Group>
                        <Text fw={700}>Participants & teams</Text>
                        <Badge variant="light">
                          {ranked.filter((person) => person.status === 'selected').length} selected ·{' '}
                          {event.groupCount * event.membersPerGroup} places
                        </Badge>
                      </Group>
                      <Group>
                        {user?.role !== 'student' && user?.role !== 'parent' && (
                          <Button size="xs" variant="light" leftSection={<IconPlus size={14} />} onClick={() => void openAddParticipant(event)}>
                            Add / recommend participant
                          </Button>
                        )}
                        {canOrganize && (
                          <>
                            {event.type !== 'group' && event.participants.some((person) => person.status === 'registered' && person.type === 'student') && (
                              <Button size="xs" color="green" variant="light" disabled={event.applicationsOpen} onClick={async () => {
                                try {
                                  const { data } = await api.post<{ selectedCount: number; remainingApplicants: number }>(`/events/${event._id}/select-recommended`);
                                  await load();
                                  notifications.show({
                                    title: 'Automatic selection complete',
                                    message: `${data.selectedCount} students selected; ${data.remainingApplicants} remain as applicants.`,
                                    color: 'green',
                                  });
                                } catch (error) {
                                  notifications.show({ title: 'Automatic selection failed', message: errorMessage(error), color: 'red' });
                                }
                              }}>
                                Auto-select recommended
                              </Button>
                            )}
                            {event.type === 'group' && (
                              <Button size="xs" variant="light" disabled={(event.groupIds?.length ?? 0) >= event.groupCount} onClick={() => void createGroupForEvent(event)}>
                                Add group
                              </Button>
                            )}
                            <Switch
                              size="sm"
                              label="Applications open"
                              checked={event.applicationsOpen}
                              onChange={(e) => void patchEvent(event, { applicationsOpen: e.currentTarget.checked })}
                            />
                            {event.type !== 'house' && event.type !== 'group' && (
                              <Button
                                size="xs"
                                variant="filled"
                                disabled={event.applicationsOpen || !event.participants.some((person) => person.status === 'selected')}
                                onClick={() => void randomizeEventGroups(event)}
                              >
                                Assign random groups
                              </Button>
                            )}
                          </>
                        )}
                      </Group>
                    </Group>

                    {event.type === 'group' && eventGroups.length > 0 && (
                      <Stack gap="sm">
                        <Title order={4}>Competition groups and member selection</Title>
                        <Grid>
                          {eventGroups.map((group) => {
                            const applicants = group.applicants ?? [];
                            const selectedMembers = applicants.filter((applicant) => applicant.status === 'selected');
                            return (
                              <Grid.Col span={{ base: 12, md: 6 }} key={group._id}>
                                <Card withBorder padding="md" radius="md">
                                  <Group justify="space-between" align="center">
                                    <div>
                                      <Text fw={600}>{group.name}</Text>
                                      <Text size="xs" c="dimmed">
                                        {selectedMembers.length}/{group.maxMembers ?? event.membersPerGroup} selected
                                      </Text>
                                    </div>
                                    <Button size="xs" variant="light" disabled={event.applicationsOpen} onClick={() => void autoSelectGroupApplicants(group)}>
                                      Auto-select
                                    </Button>
                                  </Group>
                                  {applicants.length === 0 ? (
                                    <Text size="sm" c="dimmed" mt="sm">No students recommended yet.</Text>
                                  ) : (
                                    <Stack gap={6} mt="sm">
                                      {applicants.map((applicant) => {
                                        const studentId = typeof applicant.studentId === 'string'
                                          ? applicant.studentId
                                          : applicant.studentId._id;
                                        return (
                                          <Group key={studentId} justify="space-between" align="center" wrap="nowrap">
                                            <div>
                                              <Text size="sm" fw={500}>
                                                {applicant.studentName}{applicant.isCaptain ? ' · Captain' : ''}
                                              </Text>
                                              <Text size="xs" c="dimmed">
                                                {applicant.className || 'Class not recorded'} · {applicant.status}
                                              </Text>
                                            </div>
                                            <Group gap={4} wrap="nowrap">
                                              {applicant.status !== 'selected' && (
                                                <Button size="xs" color="green" variant="light"
                                                  onClick={() => void updateGroupApplicant(group._id, studentId, { status: 'selected' })}>
                                                  Select
                                                </Button>
                                              )}
                                              {applicant.status === 'selected' && (
                                                <Button size="xs" variant="light"
                                                  onClick={() => void updateGroupApplicant(group._id, studentId, { status: 'selected', isCaptain: true })}>
                                                  Make captain
                                                </Button>
                                              )}
                                              {applicant.status !== 'rejected' && (
                                                <Button size="xs" color="red" variant="subtle"
                                                  onClick={() => void updateGroupApplicant(group._id, studentId, { status: 'rejected' })}>
                                                  Cancel
                                                </Button>
                                              )}
                                            </Group>
                                          </Group>
                                        );
                                      })}
                                    </Stack>
                                  )}
                                </Card>
                              </Grid.Col>
                            );
                          })}
                        </Grid>
                      </Stack>
                    )}

                    {ranked.length > 0 && (
                      <Table striped withTableBorder>
                        <Table.Thead>
                          <Table.Tr>
                            <Table.Th>Participant</Table.Th>
                            <Table.Th>Type</Table.Th>
                            <Table.Th>Day / period / class</Table.Th>
                            <Table.Th>Group / captain</Table.Th>
                            <Table.Th>Score</Table.Th>
                            <Table.Th>Status</Table.Th>
                            {canOrganize && <Table.Th>Action</Table.Th>}
                          </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                          {ranked.map((person) => (
                            <Table.Tr key={`${person.name}-${person.originalIndex}`}>
                              <Table.Td>{person.name}</Table.Td>
                              <Table.Td>{pretty(person.type)}</Table.Td>
                              <Table.Td>
                                {person.timetableSlot
                                  ? `${pretty(person.timetableSlot.dayOfWeek)} · P${person.timetableSlot.periodNumber} · ${person.timetableSlot.subjectName} · ${person.timetableSlot.className} ${person.timetableSlot.section}`
                                  : '—'}
                              </Table.Td>
                              <Table.Td>
                                {person.groupNumber ? `Group ${person.groupNumber}` : person.houseId ? 'House' : '—'}
                                {person.isCaptain ? ' · Captain' : ''}
                              </Table.Td>
                              <Table.Td>{person.score}</Table.Td>
                              <Table.Td>
                                <Badge
                                  variant="light"
                                  color={person.status === 'selected' ? 'green' : person.status === 'withdrawn' ? 'red' : 'gray'}
                                >
                                  {person.status}
                                </Badge>
                              </Table.Td>
                              {canOrganize && (
                                <Table.Td>
                                  <Group gap="xs">
                                    {person.status !== 'selected' && (
                                      <Button
                                        size="xs"
                                        variant="light"
                                        color="green"
                                        onClick={() => void updateParticipantStatus(event._id, person.originalIndex, 'selected')}
                                      >
                                        Select
                                      </Button>
                                    )}
                                    {person.status !== 'withdrawn' && (
                                      <Button
                                        size="xs"
                                        variant="subtle"
                                        color="red"
                                        onClick={() => void updateParticipantStatus(event._id, person.originalIndex, 'withdrawn')}
                                      >
                                        Withdraw
                                      </Button>
                                    )}
                                  </Group>
                                </Table.Td>
                              )}
                            </Table.Tr>
                          ))}
                        </Table.Tbody>
                      </Table>
                    )}
                  </Stack>
                )}
              </Card>
            );
          })}
        </Stack>
      )}

      <Modal opened={opened} onClose={() => setOpened(false)} title={<Title order={3}>Create quiz event</Title>} size="lg" centered>
        <Stack>
          <TextInput
            label="Event name"
            placeholder="Annual inter-house quiz"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.currentTarget.value })}
          />
          <Textarea
            label="Description"
            placeholder="What is this event about?"
            autosize
            minRows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.currentTarget.value })}
          />
          <Grid>
            <Grid.Col span={6}>
              <Select
                label="Competition type"
                data={eventTypes}
                value={form.type}
                onChange={(value) =>
                  value && setForm({ ...form, type: value, timetableSlot: value === 'classroom' ? form.timetableSlot : null, groupSetupMode: 'configure_later', groupIds: [], newGroupNames: [], houseIds: [] })
                }
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <TextInput
                label="Subject"
                placeholder="General knowledge"
                required
                disabled={user?.role === 'teacher' && form.type === 'classroom'}
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.currentTarget.value })}
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <TextInput
                label="Class range"
                placeholder="e.g. 6-8 or 7A"
                required
                value={form.classRange}
                onChange={(e) => setForm({ ...form, classRange: e.currentTarget.value })}
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <Select
                label="Difficulty"
                data={['easy', 'medium', 'hard', 'mixed'].map((v) => ({ value: v, label: pretty(v) }))}
                value={form.difficulty}
                onChange={(v) => v && setForm({ ...form, difficulty: v })}
              />
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput
                label="Question count"
                min={1}
                max={200}
                value={form.questionCount}
                onChange={(v) => setForm({ ...form, questionCount: Number(v) || 20 })}
              />
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput
                label="Groups / Houses"
                min={1}
                max={form.type === 'house' ? 4 : 50}
                value={form.groupCount}
                onChange={(v) => {
                  const groupCount = Number(v) || 4;
                  setForm({ ...form, groupCount, groupIds: form.groupIds.slice(0, groupCount), newGroupNames: form.newGroupNames.slice(0, groupCount), houseIds: form.houseIds.slice(0, groupCount) });
                }}
              />
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput
                label="Members per group"
                min={1}
                max={30}
                value={form.membersPerGroup}
                onChange={(v) => setForm({ ...form, membersPerGroup: Number(v) || 4 })}
              />
            </Grid.Col>
            {form.type === 'house' && (
              <Grid.Col span={12}>
                <MultiSelect
                  label="Select existing houses (optional)"
                  description={`Choose up to ${form.groupCount} houses now, or leave empty to configure participation later.`}
                  placeholder="All houses are available if none are selected"
                  searchable
                  data={houses.map((house) => ({ value: house._id, label: house.name }))}
                  value={form.houseIds}
                  onChange={(houseIds) => setForm({ ...form, houseIds })}
                  maxValues={form.groupCount}
                />
              </Grid.Col>
            )}
            {form.type === 'group' && (
              <Grid.Col span={12}>
                <Select
                  label="Competition group setup"
                  description="Choose existing groups, create groups now, or leave group setup until after the event is created."
                  data={[
                    { value: 'select_existing', label: 'Select existing groups now' },
                    { value: 'create_new', label: 'Create new groups now' },
                    { value: 'configure_later', label: 'Choose or create groups later' },
                  ]}
                  value={form.groupSetupMode}
                  onChange={(value) => {
                    if (!value) return;
                    setNewGroupNamesText('');
                    setForm({
                      ...form,
                      groupSetupMode: value as EventForm['groupSetupMode'],
                      groupIds: [],
                      newGroupNames: [],
                    });
                  }}
                />
              </Grid.Col>
            )}
            {form.type === 'group' && form.groupSetupMode === 'select_existing' && (
              <Grid.Col span={12}>
                <MultiSelect
                  label="Existing competition groups"
                  placeholder="Choose groups for this event"
                  searchable
                  data={competitionGroups.filter((group) => group.isActive !== false && (!group.eventId || group.eventId === '')).map((group) => ({
                    value: group._id,
                    label: group.code ? `${group.name} (${group.code})` : group.name,
                  }))}
                  value={form.groupIds}
                  onChange={(groupIds) => setForm({ ...form, groupIds })}
                  maxValues={form.groupCount}
                  nothingFoundMessage="No unassigned competition groups available"
                />
                <Text size="xs" c="dimmed" mt={4}>Maximum groups: {form.groupCount}. Maximum members in each group: {form.membersPerGroup}.</Text>
              </Grid.Col>
            )}
            {form.type === 'group' && form.groupSetupMode === 'create_new' && (
              <Grid.Col span={12}>
                <TextInput
                  label="New group names"
                  placeholder="e.g. Everest, Annapurna, Makalu"
                  description={`Enter up to ${form.groupCount} names, separated by commas.`}
                  value={newGroupNamesText}
                  onChange={(e) => {
                    const value = e.currentTarget.value;
                    setNewGroupNamesText(value);
                    setForm({ ...form, newGroupNames: value.split(',').map((name) => name.trim()).filter(Boolean) });
                  }}
                />
              </Grid.Col>
            )}
            <Grid.Col span={12}>
              <DateTimePicker
                label="Scheduled date & time"
                required
                value={form.scheduledAt}
                onChange={(value) => setForm({ ...form, scheduledAt: value })}
              />
            </Grid.Col>
            {staffOptions.length > 0 && (
              <Grid.Col span={12}>
                <MultiSelect
                  label="Assign event organizers (optional)"
                  placeholder="Grant event management permission to teachers or staff"
                  searchable
                  data={staffOptions.map((s) => ({
                    value: s._id,
                    label: `${s.displayName || s.username || s._id} (${pretty(s.role)})`,
                  }))}
                  value={form.organizerIds}
                  onChange={(organizerIds) => setForm({ ...form, organizerIds })}
                />
              </Grid.Col>
            )}
            {user?.role === 'teacher' && form.type === 'classroom' && (
              <Grid.Col span={12}>
                <Select
                  label="Assigned class, subject and period"
                  placeholder="Choose a lesson from your published timetable"
                  data={teacherSlots.map((slot, index) => ({
                    value: String(index),
                    label: `${slot.dayOfWeek} · Period ${slot.periodNumber} (${slot.startTime}–${slot.endTime}) · ${slot.subjectName} · ${slot.className} ${slot.section}`,
                  }))}
                  value={form.timetableSlot ? String(teacherSlots.indexOf(form.timetableSlot)) : null}
                  onChange={(value) => {
                    const slot = value === null ? null : teacherSlots[Number(value)] || null;
                    setForm({ ...form, timetableSlot: slot, subject: slot?.subjectName || '' });
                  }}
                  nothingFoundMessage="No published teaching periods found"
                />
                {!teacherSlots.length && (
                  <Text size="xs" c="dimmed" mt={5}>
                    Your account needs a published timetable assignment to create a classroom quiz.
                  </Text>
                )}
              </Grid.Col>
            )}
          </Grid>
          <Group mt="md" justify="flex-end">
            <Button variant="default" onClick={() => setOpened(false)}>Cancel</Button>
            <Button
              loading={saving}
              onClick={() => void create()}
              disabled={!form.name.trim() || !form.subject.trim() || !form.classRange.trim() || !form.scheduledAt}
            >
              {form.type === 'classroom' && !form.timetableSlot ? 'Choose a period first' : 'Create event'}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={participantEvent !== null} onClose={() => setParticipantEvent(null)} title={<Title order={3}>Add participant</Title>} centered>
        <Stack>
          {participantEvent?.type !== 'house' &&
            participantEvent?.type !== 'group' &&
            !['teacher', 'house_coordinator'].includes(user?.role || '') && (
              <Select
                label="Participant type"
                data={[
                  { value: 'student', label: 'Student' },
                  { value: 'house', label: 'Existing house' },
                  { value: 'group', label: 'New group or team' },
                  { value: 'teacher', label: 'Teacher' },
                  { value: 'school', label: 'School' },
                ]}
                value={participantType}
                onChange={(value) => {
                  if (value) {
                    setParticipantType(value);
                    setStudentId(null);
                    setParticipantName('');
                    setParticipantHouseId(null);
                  }
                }}
              />
            )}

          {participantEvent?.type === 'group' && (
            <Select
              label="Competition group"
              placeholder="Choose a group"
              data={(participantEvent.groupIds ?? [])
                .filter((group): group is CompetitionGroupChoice => typeof group !== 'string')
                .map((group) => ({ value: group._id, label: group.name }))}
              value={participantGroupId}
              onChange={setParticipantGroupId}
            />
          )}

          {participantType === 'student' && (
            <>
              {participantEvent?.type !== 'house' && !['teacher', 'house_coordinator'].includes(user?.role || '') && (
                <Select
                  label="Recommend students from"
                  data={[
                    { value: 'class', label: 'Class and section' },
                    { value: 'house', label: 'House' },
                  ]}
                  value={recommendationSource}
                  onChange={(value) => {
                    if (value === 'class' || value === 'house') {
                      setRecommendationSource(value);
                      setStudentId(null);
                      void searchStudents(studentSearch, selectedClassId || undefined, recommendationHouseId || undefined, value);
                    }
                  }}
                />
              )}
              {user?.role === 'teacher' && participantEvent?.type === 'classroom' && (
                <>
                  <Select
                    label="Timetable day"
                    placeholder="Choose a day"
                    data={[...new Set(teacherSlots
                      .filter((slot) => !participantEvent.timetableSlot || slot.academicYearId === participantEvent.timetableSlot.academicYearId)
                      .map((slot) => slot.dayOfWeek))].map((day) => ({ value: day, label: pretty(day) }))}
                    value={participantDay}
                    onChange={(day) => {
                      if (!day) return;
                      setParticipantDay(day);
                      const next = teacherSlots.findIndex((slot) =>
                        slot.dayOfWeek === day && (!participantEvent.timetableSlot || slot.academicYearId === participantEvent.timetableSlot.academicYearId),
                      );
                      if (next >= 0) {
                        const slot = teacherSlots[next];
                        setParticipantSlotKey(String(next));
                        setSelectedClassId(slot.classId);
                        setStudentId(null);
                        void searchStudents(studentSearch, slot.classId, undefined, 'class');
                      }
                    }}
                  />
                  <Select
                    label="Period · subject · class-section"
                    placeholder="Choose a timetable period"
                    data={teacherSlots
                      .map((slot, index) => ({ slot, index }))
                      .filter(({ slot }) => slot.dayOfWeek === participantDay
                        && (!participantEvent.timetableSlot || slot.academicYearId === participantEvent.timetableSlot.academicYearId))
                      .map(({ slot, index }) => ({
                        value: String(index),
                        label: `Period ${slot.periodNumber} · ${slot.subjectName} · ${slot.className} ${slot.section}`,
                      }))}
                    value={participantSlotKey}
                    onChange={(key) => {
                      if (!key) return;
                      const slot = teacherSlots[Number(key)];
                      if (!slot) return;
                      setParticipantSlotKey(key);
                      setSelectedClassId(slot.classId);
                      setStudentId(null);
                      void searchStudents(studentSearch, slot.classId, undefined, 'class');
                    }}
                  />
                  {participantSlotKey !== null && teacherSlots[Number(participantSlotKey)] && (
                    <Text size="sm" c="indigo">
                      Students will be listed from {teacherSlots[Number(participantSlotKey)].className} {teacherSlots[Number(participantSlotKey)].section}
                      {' · '}{teacherSlots[Number(participantSlotKey)].subjectName}
                      {' · '}Period {teacherSlots[Number(participantSlotKey)].periodNumber}
                    </Text>
                  )}
                </>
              )}
              {recommendationSource === 'class' ? (
                user?.role === 'teacher' && participantEvent?.type === 'classroom' ? null : (
                <Select
                  label="Class and section"
                  placeholder="Choose a class section"
                  searchable
                  data={classes.map((schoolClass) => ({
                    value: schoolClass._id,
                    label: `${schoolClass.className} ${schoolClass.section} · ${schoolClass.academicYear}`,
                  }))}
                  value={selectedClassId}
                  onChange={(value) => {
                    setSelectedClassId(value);
                    setStudentId(null);
                    void searchStudents(studentSearch, value || undefined, undefined, 'class');
                  }}
                />
                )
              ) : (
                <Select
                  label="House"
                  placeholder="Choose a house"
                  data={houses
                    .filter(
                      (house) =>
                        user?.role !== 'house_coordinator' ||
                        (typeof house.coordinatorId === 'string' ? house.coordinatorId : house.coordinatorId?._id) === user?._id,
                    )
                    .map((house) => ({ value: house._id, label: house.name }))}
                  value={recommendationHouseId}
                  onChange={(value) => {
                    setRecommendationHouseId(value);
                    setStudentId(null);
                    void searchStudents(studentSearch, undefined, value || undefined, 'house');
                  }}
                />
              )}
              {(recommendationSource === 'class' ? Boolean(selectedClassId) : Boolean(recommendationHouseId)) && (
                <Select
                  label="Choose student to recommend"
                  placeholder="Search active students"
                  searchable
                  searchValue={studentSearch}
                  onSearchChange={(value) => {
                    setStudentSearch(value);
                    void searchStudents(value);
                  }}
                  data={students.map((student) => {
                    const classInfo =
                      typeof student.currentClassId === 'object' && student.currentClassId
                        ? ` · ${student.currentClassId.className} ${student.currentClassId.section}`
                        : '';
                    return { value: student._id, label: `${student.firstName} ${student.lastName}${classInfo}` };
                  })}
                  value={studentId}
                  onChange={(value) => value && setStudentId(value)}
                  nothingFoundMessage={loadingStudents ? 'Loading…' : 'No students found'}
                />
              )}
            </>
          )}

          {participantType === 'house' && (
            <Select
              label="House"
              data={houses.map((house) => ({ value: house._id, label: house.name }))}
              value={participantHouseId}
              onChange={(value) => value && setParticipantHouseId(value)}
            />
          )}

          {(participantType === 'group' || participantType === 'teacher' || participantType === 'school') && (
            <TextInput
              label="Participant name"
              placeholder="Enter name or team name"
              value={participantName}
              onChange={(e) => setParticipantName(e.currentTarget.value)}
            />
          )}

          <Text size="sm" c="dimmed">
            Participants start as applicants. Mark selected students or teams in the standings after your selection test.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setParticipantEvent(null)}>Cancel</Button>
            <Button loading={savingParticipant} onClick={() => void saveParticipant()}>Add participant</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
