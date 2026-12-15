import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Avatar, Badge, Button, Card, Group, Select, Stack, Table, Text, TextInput, Title,
} from '@mantine/core';
import { IconSchool, IconSearch, IconUsers } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';
import type { House, Student } from '../types';

type ClassRef = { _id: string; className: string; section: string; academicYear: string };
type EventRef = {
  _id: string;
  name: string;
  scope: 'period' | 'subject' | 'class' | 'level' | 'category' | 'school';
  participationMode: 'individual' | 'group' | 'house';
  status?: string;
  classIds?: Array<string | { _id: string }>;
  createdBy?: string | { _id: string };
  timetableSlot?: { classId: string; subjectName?: string; periodNumber?: number; dayOfWeek?: string };
  houseIds?: Array<string | { _id: string }>;
  participants?: Array<{ studentId?: string }>;
};
type MyClassResponse = { class: ClassRef | null; data: Student[]; total: number; message?: string };
type HouseRecommendationRef = { studentId: string | { _id: string }; houseId: string | { _id: string }; status: 'pending' | 'reviewed' | 'approved' | 'rejected' };

function idOf(value: string | { _id: string } | null | undefined) {
  return typeof value === 'string' ? value : value?._id || '';
}

function errorMessage(error: unknown) {
  const value = error as { response?: { data?: { message?: string | string[] } } };
  const message = value.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : message || 'Please try again.';
}

export function MyClassStudentsPage() {
  const { user } = useAuth();
  const [classInfo, setClassInfo] = useState<ClassRef | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [houses, setHouses] = useState<House[]>([]);
  const [events, setEvents] = useState<EventRef[]>([]);
  const [houseRecommendations, setHouseRecommendations] = useState<HouseRecommendationRef[]>([]);
  const [houseChoices, setHouseChoices] = useState<Record<string, string | null>>({});
  const [eventChoices, setEventChoices] = useState<Record<string, string | null>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [classResult, houseResult, eventResult, recommendationResult] = await Promise.all([
        api.get<MyClassResponse>('/students/my-class'),
        api.get<House[]>('/houses'),
        api.get<EventRef[]>('/events'),
        api.get<HouseRecommendationRef[]>('/houses/recommendations'),
      ]);
      setClassInfo(classResult.data.class);
      setStudents(classResult.data.data || []);
      setHouses(houseResult.data.filter((house) => house.isActive !== false));
      setEvents(eventResult.data.filter((event) => !['completed', 'cancelled'].includes(event.status || '')));
      setHouseRecommendations(recommendationResult.data);
    } catch (error) {
      notifications.show({ title: 'Could not load your class students', message: errorMessage(error), color: 'red' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return students;
    return students.filter((student) =>
      [student.firstName, student.middleName, student.lastName, student.nameNepali, student.admissionNumber, String(student.rollNumber ?? '')]
        .some((value) => value?.toLowerCase().includes(term)),
    );
  }, [students, search]);

  const eventsForStudent = (student: Student) => {
    const studentHouseId = idOf(student.houseId as string | { _id: string } | null | undefined);
    return events.filter((event) => {
      const existing = event.participants?.some((participant) => participant.studentId === student._id);
      if (existing) return false;
      if (event.scope === 'period') {
        const ownerId = idOf(event.createdBy);
        return ownerId === user?._id && event.timetableSlot?.classId === classInfo?._id;
      }
      const allowedClassIds = (event.classIds || []).map((value) => idOf(value));
      if (allowedClassIds.length && !allowedClassIds.includes(classInfo?._id || '')) return false;
      if (event.participationMode === 'house') {
        const allowedHouseIds = (event.houseIds || []).map((value) => idOf(value));
        return Boolean(studentHouseId) && (!allowedHouseIds.length || allowedHouseIds.includes(studentHouseId));
      }
      return true;
    });
  };

  const recommendHouse = async (student: Student) => {
    const houseId = houseChoices[student._id];
    if (!houseId) return;
    setBusyStudentId(student._id);
    try {
      await api.post('/houses/recommendations', {
        studentId: student._id,
        houseId,
        classId: classInfo?._id,
        academicYear: classInfo?.academicYear,
        note: 'Recommended by class teacher from My Class Students.',
      });
      notifications.show({ title: 'House recommendation sent', message: 'The assigned house coordinator can review this recommendation.', color: 'green' });
      setHouseChoices((current) => ({ ...current, [student._id]: null }));
      await load();
    } catch (error) {
      notifications.show({ title: 'House recommendation failed', message: errorMessage(error), color: 'red' });
    } finally {
      setBusyStudentId(null);
    }
  };

  const recommendForQuiz = async (student: Student) => {
    const eventId = eventChoices[student._id];
    if (!eventId) return;
    setBusyStudentId(student._id);
    try {
      await api.post(`/events/${eventId}/participants`, {
        type: 'student',
        studentId: student._id,
        name: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '),
      });
      notifications.show({ title: 'Quiz recommendation submitted', message: 'The student has been added to the selected event candidate list.', color: 'green' });
      setEventChoices((current) => ({ ...current, [student._id]: null }));
      await load();
    } catch (error) {
      notifications.show({ title: 'Quiz recommendation failed', message: errorMessage(error), color: 'red' });
    } finally {
      setBusyStudentId(null);
    }
  };

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <div>
          <Text size="sm" c="dimmed">Class teacher workspace</Text>
          <Title order={2}>My Class Students</Title>
          <Text c="dimmed" size="sm">Only active students from your assigned class section are shown here.</Text>
        </div>
        <Button variant="light" leftSection={<IconUsers size={16} />} onClick={() => void load()} loading={loading}>Refresh</Button>
      </Group>

      {!classInfo ? (
        <Alert color="yellow" title="No class section assigned">{loading ? 'Loading your assignment…' : 'Your account is not currently assigned as the class teacher of an active section. Contact the academic office.'}</Alert>
      ) : (
        <>
          <Card withBorder radius="lg" padding="lg">
            <Group justify="space-between" wrap="wrap">
              <Group gap="sm">
                <Avatar color="blue" radius="md"><IconSchool size={22} /></Avatar>
                <div>
                  <Title order={3}>{classInfo.className} — Section {classInfo.section}</Title>
                  <Text size="sm" c="dimmed">Academic year {classInfo.academicYear}</Text>
                </div>
              </Group>
              <Badge size="lg" variant="light">{students.length} active students</Badge>
            </Group>
          </Card>

          <Card withBorder radius="lg" padding="md">
            <TextInput label="Search this class" placeholder="Student name, Nepali name, admission or roll number" leftSection={<IconSearch size={16} />} value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
          </Card>

          <Card withBorder radius="lg" padding={0}>
            <Table.ScrollContainer minWidth={1050}>
              <Table verticalSpacing="sm" highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Student</Table.Th>
                    <Table.Th>Roll / Admission</Table.Th>
                    <Table.Th>House</Table.Th>
                    <Table.Th>Recommend for house</Table.Th>
                    <Table.Th>Quiz recommendation</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {filteredStudents.map((student) => {
                    const assignedHouse = student.houseId && typeof student.houseId === 'object' ? student.houseId : null;
                    const eligibleEvents = eventsForStudent(student);
                    const busy = busyStudentId === student._id;
                    return (
                      <Table.Tr key={student._id}>
                        <Table.Td>
                          <Group gap="sm" wrap="nowrap">
                            <Avatar src={student.profileImage} color="indigo" radius="xl">{student.firstName[0]}{student.lastName[0]}</Avatar>
                            <div>
                              <Text fw={600}>{student.firstName} {student.middleName ? `${student.middleName} ` : ''}{student.lastName}</Text>
                              {student.nameNepali && <Text size="xs" c="dimmed">{student.nameNepali}</Text>}
                              <Text size="xs" c="dimmed">{student.gender || 'Gender not set'}</Text>
                            </div>
                          </Group>
                        </Table.Td>
                        <Table.Td><Text size="sm">Roll: {student.rollNumber ?? '—'}</Text><Text size="xs" c="dimmed">{student.admissionNumber}</Text></Table.Td>
                        <Table.Td>
                          {assignedHouse ? <Badge color={assignedHouse.color} variant="light">{assignedHouse.name}</Badge> : <Badge color="gray" variant="outline">Not assigned</Badge>}
                        </Table.Td>
                        <Table.Td>
                          {assignedHouse ? <Text size="xs" c="dimmed">Already assigned</Text> : houseRecommendations.some((recommendation) => {
                            const recStudentId = idOf(recommendation.studentId);
                            return recStudentId === student._id && ['pending', 'reviewed'].includes(recommendation.status);
                          }) ? <Badge color="yellow" variant="light">Recommendation pending</Badge> : (
                            <Group gap="xs" wrap="nowrap">
                              <Select aria-label={`Choose house for ${student.firstName}`} placeholder="Select house" size="xs" w={145} value={houseChoices[student._id] || null} onChange={(value) => setHouseChoices((current) => ({ ...current, [student._id]: value }))} data={houses.map((house) => ({ value: house._id, label: house.name }))} />
                              <Button size="xs" variant="light" disabled={!houseChoices[student._id]} loading={busy} onClick={() => void recommendHouse(student)}>Recommend</Button>
                            </Group>
                          )}
                        </Table.Td>
                        <Table.Td>
                          <Group gap="xs" wrap="nowrap">
                            <Select
                              aria-label={`Choose quiz event for ${student.firstName}`}
                              placeholder="Select eligible event"
                              size="xs"
                              w={190}
                              value={eventChoices[student._id] || null}
                              onChange={(value) => setEventChoices((current) => ({ ...current, [student._id]: value }))}
                              data={eligibleEvents.map((event) => ({ value: event._id, label: `${event.name} · ${event.scope}` }))}
                              searchable
                              nothingFoundMessage="No eligible events"
                            />
                            <Button size="xs" variant="light" disabled={!eventChoices[student._id]} loading={busy} onClick={() => void recommendForQuiz(student)}>Recommend</Button>
                          </Group>
                          <Text size="xs" c="dimmed" mt={4}>Period events are limited to your own verified timetable and this section.</Text>
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                  {!loading && filteredStudents.length === 0 && <Table.Tr><Table.Td colSpan={5}><Text c="dimmed" ta="center" py="xl">No students match your search.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>
          <Text size="xs" c="dimmed">House recommendations go to the relevant house coordinator. Quiz recommendations are checked again by the backend against the event scope, role, section, house and timetable permissions.</Text>
        </>
      )}
    </Stack>
  );
}
