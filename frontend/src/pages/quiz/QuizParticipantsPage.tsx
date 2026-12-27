import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Card, Checkbox, Group, Loader, Pagination, SimpleGrid, Stack, Table, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../lib/api';
import { markQuizWorkspaceSaved } from '../../lib/quizWorkspace';

type Student = {
  _id: string; firstName: string; middleName?: string; lastName: string;
  admissionNumber?: string; rollNumber?: number; status: string;
  currentClassId?: { _id?: string; className?: string; section?: string } | string;
  houseId?: { _id: string; name: string } | string;
};
type Quiz = {
  _id: string; title: string; participationMode: string; programmeType?: string;
  classId?: { _id?: string; className?: string; section?: string } | string;
  className?: string; section?: string; candidateStudentIds?: string[];
  participantCount?: number; groupCount?: number; membersPerGroup?: number;
  eventGroups?: Array<{ groupNumber: number; name: string; studentIds: string[]; captainStudentId?: string }>;
  eventHouses?: Array<{ houseId: string; name: string; studentIds: string[]; captainStudentId?: string }>;
};
type PageData = { data: Student[]; pagination: { total: number; page: number; totalPages: number } };

const studentName = (student: Student) => [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ');

export function QuizParticipantsPage() {
  const { quizId = '' } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [className, setClassName] = useState<string | null>(null);
  const [section, setSection] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalStudents, setTotalStudents] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const classInfo = typeof quiz?.classId === 'object' ? quiz.classId : undefined;
  const targetClass = quiz?.className || classInfo?.className || '';
  const targetSection = quiz?.section || classInfo?.section || '';

  const load = async (nextPage = page) => {
    setLoading(true);
    try {
      const quizResponse = await api.get<Quiz>(`/quiz/quizzes/${quizId}`);
      const currentQuiz = quizResponse.data;
      setQuiz(currentQuiz);
      setSelected((currentQuiz.candidateStudentIds || []).map(String));
      const resolvedClass = typeof currentQuiz.classId === 'object' ? currentQuiz.classId?.className : currentQuiz.className;
      const resolvedSection = typeof currentQuiz.classId === 'object' ? currentQuiz.classId?.section : currentQuiz.section;
      const params: Record<string, unknown> = { page: nextPage, limit: 50, status: 'active', search: query || undefined };
      if (className || resolvedClass) params.className = className || resolvedClass;
      if (section || resolvedSection) params.section = section || resolvedSection;
      const { data } = await api.get<PageData>('/students', { params });
      setStudents(data.data || []);
      setPage(data.pagination?.page || nextPage);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalStudents(data.pagination?.total || 0);
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      notifications.show({ title: 'Could not load participants', message: message || 'Check student and quiz access.', color: 'red' });
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(1); }, [quizId, query, className, section]);

  const selectedOnPage = useMemo(() => students.filter(student => selected.includes(student._id)).length, [students, selected]);
  const toggleStudent = (studentId: string, checked: boolean) => setSelected(current =>
    checked ? [...new Set([...current, studentId])] : current.filter(id => id !== studentId),
  );

  const save = async () => {
    if (!quiz) return;
    if (quiz.participationMode === 'individual' && selected.length === 0) {
      notifications.show({ title: 'Select participants', message: 'Choose at least one active student for an individual quiz.', color: 'yellow' });
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/quiz/quizzes/${quizId}`, { candidateStudentIds: selected });
      markQuizWorkspaceSaved(quizId, 'participants');\n      notifications.show({ title: 'Participant roster saved', message: `${selected.length} student(s) shortlisted for this quiz.`, color: 'green' });
      await load(page);
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
      notifications.show({ title: 'Could not save roster', message: Array.isArray(message) ? message.join(', ') : message || 'Review quiz permissions and class restrictions.', color: 'red' });
    } finally { setSaving(false); }
  };

  if (loading && !quiz) return <Group justify="center" p="xl"><Loader /></Group>;
  if (!quiz) return <Alert color="red" title="Quiz unavailable">The quiz or its participant roster could not be loaded.</Alert>;

  const teamMode = quiz.participationMode === 'house' || quiz.participationMode === 'group' || quiz.participationMode === 'team';
  const teamCards = quiz.participationMode === 'house' ? (quiz.eventHouses || []) : (quiz.eventGroups || []);
  return <Stack gap="lg">
    <Group justify="space-between" align="flex-start">
      <div><Title order={2}>Players & teams</Title><Text c="dimmed" mt={4}>{quiz.title}</Text></div>
      <Badge size="lg" variant="light" tt="capitalize">{quiz.participationMode}</Badge>
    </Group>
    <SimpleGrid cols={{ base: 1, sm: 3 }}>
      <Card withBorder><Text size="xs" c="dimmed">SHORTLISTED STUDENTS</Text><Title order={2}>{selected.length}</Title></Card>
      <Card withBorder><Text size="xs" c="dimmed">ACTIVE STUDENTS IN SCOPE</Text><Title order={2}>{totalStudents}</Title></Card>
      <Card withBorder><Text size="xs" c="dimmed">TARGET PARTICIPANTS</Text><Title order={2}>{quiz.participantCount || quiz.groupCount || '—'}</Title></Card>
    </SimpleGrid>
    {teamMode && <Card withBorder p="lg">
      <Group justify="space-between"><div><Title order={4}>{quiz.participationMode === 'house' ? 'Participating houses' : 'Competition groups'}</Title><Text size="sm" c="dimmed">Team membership is shown from the quiz roster. Permanent house and group administration remains in the existing school management page.</Text></div><Button variant="light" onClick={() => navigate('/houses-groups')}>Manage houses & groups</Button></Group>
      {teamCards.length ? <SimpleGrid cols={{ base: 1, sm: 2 }} mt="md">{teamCards.map((team, index) => <Card key={team.name + index} withBorder>
        <Group justify="space-between"><Text fw={700}>{team.name}</Text><Badge>{team.studentIds.length} members</Badge></Group>
        <Text size="xs" c="dimmed" mt="xs">Captain: {team.captainStudentId || 'Not assigned'}</Text>
      </Card>)}</SimpleGrid> : <Alert color="yellow" mt="md" title="Team roster not configured">Configure and select the participating teams before starting the quiz.</Alert>}
    </Card>}
    <Card withBorder p="lg">
      <Group justify="space-between" align="flex-start">
        <div><Title order={4}>{teamMode ? 'Eligible student shortlist' : 'Select individual participants'}</Title><Text size="sm" c="dimmed">Only active students are listed. For period-wise quizzes, the class and section are pre-filtered automatically.</Text></div>
        <Badge color="indigo" variant="light">{selected.length} selected</Badge>
      </Group>
      <SimpleGrid cols={{ base: 1, sm: 3 }} mt="md">
        <TextInput label="Search students" placeholder="Name or admission number" value={search} onChange={event => setSearch(event.currentTarget.value)} onKeyDown={event => { if (event.key === 'Enter') { setQuery(search.trim()); setPage(1); } }} />
        <TextInput label="Class filter" value={className ?? targetClass} onChange={event => setClassName(event.currentTarget.value || null)} placeholder="All classes" />
        <TextInput label="Section filter" value={section ?? targetSection} onChange={event => setSection(event.currentTarget.value || null)} placeholder="All sections" />
      </SimpleGrid>
      <Group justify="space-between" mt="md">
        <Text size="xs" c="dimmed">{totalStudents} active student(s) · {selectedOnPage} selected on this page</Text>
        <Group gap="xs"><Button size="xs" variant="light" onClick={() => setSelected(current => [...new Set([...current, ...students.map(student => student._id)])])}>Select page</Button><Button size="xs" variant="subtle" onClick={() => setSelected(current => current.filter(id => !students.some(student => student._id === id)))}>Clear page</Button></Group>
      </Group>
      <Table.ScrollContainer minWidth={700} mt="sm">
        <Table striped highlightOnHover>
          <Table.Thead><Table.Tr><Table.Th>Select</Table.Th><Table.Th>Student</Table.Th><Table.Th>Admission no.</Table.Th><Table.Th>Class / section</Table.Th><Table.Th>Roll</Table.Th><Table.Th>House</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>{students.map(student => {
            const currentClass = typeof student.currentClassId === 'object' ? student.currentClassId : undefined;
            const house = typeof student.houseId === 'object' ? student.houseId.name : '—';
            return <Table.Tr key={student._id}>
              <Table.Td><Checkbox aria-label={`Select ${studentName(student)}`} checked={selected.includes(student._id)} onChange={event => toggleStudent(student._id, event.currentTarget.checked)} /></Table.Td>
              <Table.Td><Text fw={600}>{studentName(student)}</Text></Table.Td>
              <Table.Td>{student.admissionNumber || '—'}</Table.Td>
              <Table.Td>{[currentClass?.className, currentClass?.section].filter(Boolean).join(' ') || '—'}</Table.Td>
              <Table.Td>{student.rollNumber ?? '—'}</Table.Td>
              <Table.Td>{house}</Table.Td>
            </Table.Tr>;
          })}{!students.length && <Table.Tr><Table.Td colSpan={6}><Text ta="center" c="dimmed" py="lg">No active students found in this scope.</Text></Table.Td></Table.Tr>}</Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      <Group justify="space-between" mt="md">
        <Pagination value={page} onChange={value => void load(value)} total={totalPages} />
        <Button loading={saving} onClick={() => void save()}>Save participant roster</Button>
      </Group>
    </Card>
    {teamMode && <Alert color="blue" title="Team assignment note">This page saves the quiz’s eligible student shortlist. House membership and group formation are separate school-level records; this page does not silently change a student’s permanent house assignment.</Alert>}
  </Stack>;
}
