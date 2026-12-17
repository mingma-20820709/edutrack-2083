import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  Card,
  Divider,
  Group,
  Modal,
  NumberInput,
  Select,
  SimpleGrid,
  Table,
  Tabs,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import { IconArrowLeft, IconPlus } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import type { PaginatedResponse, SchoolClass, Student } from '../types';
import { useAuth } from '../lib/useAuth';
import { formatNepaliDateFromEnglish } from '../lib/calendarDates';

interface AcademicYear {
  _id: string;
  name: string;
  status: string;
}

interface EnrollmentRecord {
  _id: string;
  academicYearId: { _id: string; name: string };
  classId: { className: string; section: string };
  enrollmentType: string;
  status: string;
  enrollmentDate: string;
}

interface FamilyChild extends Student {
  relationship: {
    _id: string;
    relationship: string;
    isPrimaryContact: boolean;
    canViewResults: boolean;
    canViewAttendance: boolean;
    canReceiveNotifications: boolean;
  };
  enrollments: EnrollmentRecord[];
  feeSummary: { total: number; paid: number; due: number };
  feeCharges: Array<{
    _id: string;
    category: string;
    month?: string;
    amount: number;
    paidAmount: number;
    status: string;
    academicYearId: { name: string };
  }>;
  feePayments: Array<{
    _id: string;
    amount: number;
    paidAt: string;
    paymentMethod?: string;
    receiptNumber?: string;
    feeId?: { category: string; month?: string };
    receivedBy?: string | { displayName?: string; username?: string };
  }>;
}

interface ParentProfile {
  parent: {
    _id: string;
    displayName?: string;
    displayNameNepali?: string;
    username?: string;
    email?: string;
    phoneNumber?: string;
    spouseName?: string;
    spousePhoneNumber?: string;
    occupation?: string;
    employerName?: string;
    workplaceAddress?: string;
    permanentAddress?: string;
    temporaryAddress?: string;
    spouseOccupation?: string;
    spouseEmployerName?: string;
    spouseWorkplaceAddress?: string;
    profileImage?: string;
    isActive: boolean;
  };
  spouse: { name: string; phoneNumber?: string; relationship: string } | null;
  children: FamilyChild[];
}

const relationshipOptions = [
  { value: 'father', label: 'Father' },
  { value: 'mother', label: 'Mother' },
  { value: 'step_father', label: 'Stepfather' },
  { value: 'step_mother', label: 'Stepmother' },
  { value: 'guardian', label: 'Guardian' },
  { value: 'grandparent', label: 'Grandparent' },
  { value: 'uncle', label: 'Uncle' },
  { value: 'aunt', label: 'Aunt' },
  { value: 'sibling', label: 'Sibling' },
  { value: 'other', label: 'Other relative' },
  { value: 'neighbor', label: 'Neighbor' },
];

const emptyStudent = {
  profileImage: '',
  rollNumber: 0,
  admissionNumber: '',
  firstName: '',
  middleName: '',
  lastName: '',
  nameNepali: '',
  gender: '',
  dateOfBirth: '',
  livesWith: '',
  address: '',
  bloodGroup: '',
  hobbies: '',
  physicalConditions: '',
  mentalHealthConditions: '',
  permanentAddress: '',
  temporaryAddress: '',
};

function errorText(error: unknown) {
  const response = error as { response?: { data?: { message?: string | string[] } } };
  const message = response.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : message || 'Unknown error';
}

export function ParentProfilePage() {
  const { parentId = '' } = useParams();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [profile, setProfile] = useState<ParentProfile | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    profileImage: '',
    displayName: '',
    displayNameNepali: '',
    phoneNumber: '',
    occupation: '',
    employerName: '',
    workplaceAddress: '',
    permanentAddress: '',
    temporaryAddress: '',
    spouseName: '',
    spousePhoneNumber: '',
    spouseOccupation: '',
    spouseEmployerName: '',
    spouseWorkplaceAddress: '',
  });
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [existingStudentId, setExistingStudentId] = useState<string | null>(null);
  const [relationship, setRelationship] = useState('guardian');
  const [isPrimaryContact, setIsPrimaryContact] = useState(false);
  const [academicYearId, setAcademicYearId] = useState<string | null>(null);
  const [classId, setClassId] = useState<string | null>(null);
  const [enrollmentType, setEnrollmentType] = useState('new');
  const [remarks, setRemarks] = useState('');
  const [studentForm, setStudentForm] = useState(emptyStudent);

  const loadProfile = useCallback(async () => {
    if (!parentId) return;
    const { data } = await api.get<ParentProfile>(`/parent-students/parent/${parentId}/profile`);
    setProfile(data);
    setProfileForm({
      profileImage: data.parent.profileImage || '',
      displayName: data.parent.displayName || '',
      displayNameNepali: data.parent.displayNameNepali || '',
      phoneNumber: data.parent.phoneNumber || '',
      occupation: data.parent.occupation || '',
      employerName: data.parent.employerName || '',
      workplaceAddress: data.parent.workplaceAddress || '',
      permanentAddress: data.parent.permanentAddress || '',
      temporaryAddress: data.parent.temporaryAddress || '',
      spouseName: data.parent.spouseName || '',
      spousePhoneNumber: data.parent.spousePhoneNumber || '',
      spouseOccupation: data.parent.spouseOccupation || '',
      spouseEmployerName: data.parent.spouseEmployerName || '',
      spouseWorkplaceAddress: data.parent.spouseWorkplaceAddress || '',
    });
  }, [parentId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const request = isAdmin
        ? Promise.all([
            loadProfile(),
            api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 100 } }),
            api.get<PaginatedResponse<AcademicYear>>('/academic-years', { params: { page: 1, limit: 100 } }),
            api.get<PaginatedResponse<SchoolClass>>('/classes', { params: { page: 1, limit: 100, isActive: true } }),
          ]).then(([, studentResponse, yearResponse, classResponse]) => {
            setStudents(studentResponse.data.data);
            setYears(yearResponse.data.data);
            setClasses(classResponse.data.data);
          })
        : loadProfile();
      void request.catch((error: unknown) => {
        notifications.show({ title: 'Could not load family profile', message: errorText(error), color: 'red' });
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isAdmin, loadProfile]);

  const availableStudents = useMemo(() => {
    const linkedIds = new Set(profile?.children.map((child) => child._id) || []);
    return students.filter((student) => !linkedIds.has(student._id));
  }, [profile, students]);

  const availableClasses = useMemo(() => {
    const selectedYear = years.find((year) => year._id === academicYearId);
    return classes.filter((schoolClass) => schoolClass.academicYear === selectedYear?.name);
  }, [academicYearId, classes, years]);

  const addChild = async () => {
    if (Boolean(existingStudentId) === (mode === 'new')) return;
    if (Boolean(classId) !== Boolean(academicYearId)) {
      notifications.show({ title: 'Select both enrollment fields', message: 'Choose both an academic year and class, or leave both blank.', color: 'yellow' });
      return;
    }

    setLoading(true);
    try {
      await api.post(`/parent-students/parent/${parentId}/students`, {
        existingStudentId: mode === 'existing' ? existingStudentId : undefined,
        student: mode === 'new' ? {
          ...studentForm,
          rollNumber: studentForm.rollNumber || undefined,
          gender: studentForm.gender || undefined,
          bloodGroup: studentForm.bloodGroup || undefined,
          dateOfBirth: studentForm.dateOfBirth || undefined,
          address: studentForm.address || undefined,
        } : undefined,
        relationship,
        isPrimaryContact,
        classId: classId || undefined,
        academicYearId: academicYearId || undefined,
        enrollmentType: academicYearId ? enrollmentType : undefined,
        rollNumber: studentForm.rollNumber || undefined,
        remarks: remarks || undefined,
      });
      notifications.show({ title: mode === 'new' ? 'Student added to family' : 'Student linked', message: academicYearId ? 'The student was enrolled and linked to this parent.' : 'The student was linked to this parent.', color: 'green' });
      setModalOpen(false);
      setExistingStudentId(null);
      setStudentForm(emptyStudent);
      setClassId(null);
      setRemarks('');
      await loadProfile();
    } catch (error: unknown) {
      notifications.show({ title: 'Could not add student', message: errorText(error), color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const updateRelationship = async (child: FamilyChild, value: string | null) => {
    if (!value) return;
    try {
      await api.patch(`/parent-students/links/${child.relationship._id}`, { relationship: value });
      await loadProfile();
    } catch (error: unknown) {
      notifications.show({ title: 'Could not update relationship', message: errorText(error), color: 'red' });
    }
  };

  const updateLinkPermission = async (
    child: FamilyChild,
    field: 'canViewResults' | 'canViewAttendance' | 'canReceiveNotifications',
    value: boolean,
  ) => {
    try {
      await api.patch('/parent-students/links/' + child.relationship._id, { [field]: value });
      await loadProfile();
      notifications.show({ title: 'Parent access updated', message: 'The linked student permissions were saved.', color: 'green' });
    } catch (error: unknown) {
      notifications.show({ title: 'Could not update parent access', message: errorText(error), color: 'red' });
    }
  };

  const unlinkChild = async (child: FamilyChild) => {
    if (!window.confirm(`Unlink ${child.firstName} ${child.lastName} from this parent? Student records and enrollment history will be kept.`)) return;
    try {
      await api.patch(`/parent-students/links/${child.relationship._id}`, { isActive: false });
      notifications.show({ title: 'Relationship archived', message: 'Student data and enrollment history have been preserved.', color: 'green' });
      await loadProfile();
    } catch (error: unknown) {
      notifications.show({ title: 'Could not unlink student', message: errorText(error), color: 'red' });
    }
  };

  const saveParentDetails = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      await api.patch(`/users/${profile.parent._id}`, {
        profileImage: profileForm.profileImage || undefined,
        displayName: profileForm.displayName,
        phoneNumber: profileForm.phoneNumber || undefined,
        occupation: profileForm.occupation,
        employerName: profileForm.employerName,
        workplaceAddress: profileForm.workplaceAddress,
        permanentAddress: profileForm.permanentAddress,
        temporaryAddress: profileForm.temporaryAddress,
        spouseName: profileForm.spouseName,
        spousePhoneNumber: profileForm.spousePhoneNumber || undefined,
        spouseOccupation: profileForm.spouseOccupation,
        spouseEmployerName: profileForm.spouseEmployerName,
        spouseWorkplaceAddress: profileForm.spouseWorkplaceAddress,
      });
      setEditProfileOpen(false);
      await loadProfile();
      notifications.show({ title: 'Family details updated', message: 'Parent and spouse contact details were saved.', color: 'green' });
    } catch (error: unknown) {
      notifications.show({ title: 'Could not update family details', message: errorText(error), color: 'red' });
    } finally {
      setLoading(false);
    }
  };

  const canAdd = mode === 'existing'
    ? Boolean(existingStudentId)
    : Boolean(studentForm.admissionNumber.trim() && studentForm.firstName.trim() && studentForm.lastName.trim());

  if (!profile) {
    return <div className="page"><Text c="dimmed">Loading parent profile…</Text></div>;
  }

  return (
    <div className="page">
      <Group justify="space-between" align="flex-start">
        <Group align="center" gap="lg">
          <Avatar src={profile.parent.profileImage} radius="xl" size={96} color="indigo">
            {(profile.parent.displayName || profile.parent.username || 'P')[0]}
          </Avatar>
          <div>
            <Button component={Link} to="/parents" variant="subtle" leftSection={<IconArrowLeft size={16} />} px={0}>All parents</Button>
            <Text c="dimmed" size="sm" mt="sm">Family profile</Text>
            <Title order={2}>{profile.parent.displayName || profile.parent.username || 'Parent / guardian'}</Title>
            <Text c="dimmed">{profile.parent.email || 'No email'}{profile.parent.phoneNumber ? ` · ${profile.parent.phoneNumber}` : ''}</Text>
          </div>
        </Group>
        <Group>
          {user?.role === 'admin' && <Button variant="light" onClick={() => setEditProfileOpen(true)}>Edit family details</Button>}
          {isAdmin && <Button leftSection={<IconPlus size={18} />} onClick={() => setModalOpen(true)}>Link or add student</Button>}
        </Group>
      </Group>

      <Card className="family-detail-hero" mt="lg" mb="xl" padding="xl" radius="lg" withBorder>
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="lg">
          <div className="family-detail-stat">
            <Text size="xs" c="dimmed">ACCOUNT STATUS</Text>
            <Badge mt={8} size="lg" variant="light" color={profile.parent.isActive ? 'teal' : 'gray'}>
              {profile.parent.isActive ? 'Active' : 'Inactive'}
            </Badge>
          </div>
          <div className="family-detail-stat">
            <Text size="xs" c="dimmed">LINKED STUDENTS</Text>
            <Title order={3} mt={6}>{profile.children.length}</Title>
          </div>
          <div className="family-detail-stat">
            <Text size="xs" c="dimmed">PRIMARY PHONE</Text>
            <Text fw={700} mt={8}>{profile.parent.phoneNumber || 'Not recorded'}</Text>
          </div>
          <div className="family-detail-stat">
            <Text size="xs" c="dimmed">SPOUSE / FAMILY</Text>
            <Text fw={700} mt={8}>{profile.spouse ? `${profile.spouse.relationship}: ${profile.spouse.name}` : 'Not recorded'}</Text>
          </div>
        </SimpleGrid>
      </Card>

      <SimpleGrid cols={{ base: 1, md: 3 }} mb="xl" spacing="lg">
        <Card className="family-info-card" padding="lg" radius="lg" withBorder>
          <Text size="sm" fw={700}>Personal & employment</Text>
          <Divider my="sm" />
          <div className="family-info-row"><Text c="dimmed">Occupation</Text><Text fw={600}>{profile.parent.occupation || 'Not recorded'}</Text></div>
          <div className="family-info-row"><Text c="dimmed">Employer</Text><Text fw={600}>{profile.parent.employerName || 'Not recorded'}</Text></div>
          <div className="family-info-row"><Text c="dimmed">Workplace</Text><Text fw={600}>{profile.parent.workplaceAddress || 'Not recorded'}</Text></div>
        </Card>
        <Card className="family-info-card" padding="lg" radius="lg" withBorder>
          <Text size="sm" fw={700}>Addresses</Text>
          <Divider my="sm" />
          <div className="family-info-row"><Text c="dimmed">Permanent</Text><Text fw={600}>{profile.parent.permanentAddress || 'Not recorded'}</Text></div>
          <div className="family-info-row"><Text c="dimmed">Temporary</Text><Text fw={600}>{profile.parent.temporaryAddress || 'Not recorded'}</Text></div>
        </Card>
        <Card className="family-info-card" padding="lg" radius="lg" withBorder>
          <Text size="sm" fw={700}>Spouse & relatives</Text>
          <Divider my="sm" />
          <div className="family-info-row"><Text c="dimmed">Name</Text><Text fw={600}>{profile.spouse?.name || 'Not recorded'}</Text></div>
          <div className="family-info-row"><Text c="dimmed">Phone</Text><Text fw={600}>{profile.spouse?.phoneNumber || 'Not recorded'}</Text></div>
          <div className="family-info-row"><Text c="dimmed">Occupation</Text><Text fw={600}>{profile.parent.spouseOccupation || 'Not recorded'}</Text></div>
          <div className="family-info-row"><Text c="dimmed">Employer</Text><Text fw={600}>{profile.parent.spouseEmployerName || 'Not recorded'}</Text></div>
          <div className="family-info-row"><Text c="dimmed">Workplace</Text><Text fw={600}>{profile.parent.spouseWorkplaceAddress || 'Not recorded'}</Text></div>
        </Card>
      </SimpleGrid>

      <Title order={4} mb="sm">Linked students</Title>
      {profile.children.length === 0 && <Text c="dimmed" mb="md">No students are linked to this parent yet.</Text>}
      {profile.children.map((child) => (
        <Card className="family-child-card" key={child._id} mb="lg" padding="lg" radius="lg" withBorder>
          <Group justify="space-between" align="flex-start">
            <Group align="flex-start" gap="md" wrap="nowrap">
              <Avatar src={child.profileImage} radius="xl" size={64} color="violet">
                {child.firstName[0]}{child.lastName[0]}
              </Avatar>
              <div>
                <Button component={Link} to={`/students/${child._id}`} variant="subtle" px={0} size="lg">
                  {child.firstName} {child.middleName ? `${child.middleName} ` : ''}{child.lastName}
                </Button>
                {child.nameNepali && <Text size="sm" c="dimmed">{child.nameNepali}</Text>}
                <Text size="sm" c="dimmed">{child.admissionNumber} · {child.gender || 'Gender not set'} · {child.status}</Text>
                <Text size="sm" mt="xs">
                  Current class: {child.currentClassId && typeof child.currentClassId === 'object' ? `${child.currentClassId.className} - ${child.currentClassId.section}` : 'Not assigned'}
                </Text>
              </div>
            </Group>
            {isAdmin ? (
              <Group align="flex-end">
                <Select label="Relationship" value={child.relationship.relationship} onChange={(value) => void updateRelationship(child, value)} data={relationshipOptions} />
                <Checkbox label="Primary contact" checked={child.relationship.isPrimaryContact} onChange={async (event) => {
                  try {
                    await api.patch(`/parent-students/links/${child.relationship._id}`, { isPrimaryContact: event.currentTarget.checked });
                    await loadProfile();
                  } catch (error: unknown) {
                    notifications.show({ title: 'Could not update primary contact', message: errorText(error), color: 'red' });
                  }
                }} />
                <Button variant="light" color="red" onClick={() => void unlinkChild(child)}>Unlink</Button>
              </Group>
            ) : <Badge variant="light" tt="capitalize">{child.relationship.relationship}</Badge>}
          </Group>
          {isAdmin && (
            <SimpleGrid cols={{ base: 1, sm: 3 }} mt="md">
              <Checkbox label="Can view results" checked={child.relationship.canViewResults} onChange={(event) => void updateLinkPermission(child, 'canViewResults', event.currentTarget.checked)} />
              <Checkbox label="Can view attendance" checked={child.relationship.canViewAttendance} onChange={(event) => void updateLinkPermission(child, 'canViewAttendance', event.currentTarget.checked)} />
              <Checkbox label="Receive notifications" checked={child.relationship.canReceiveNotifications} onChange={(event) => void updateLinkPermission(child, 'canReceiveNotifications', event.currentTarget.checked)} />
            </SimpleGrid>
          )}
          <Group mt="md" mb="md">
            <Badge color="blue" variant="light">Fees: NPR {child.feeSummary.total}</Badge>
            <Badge color="teal" variant="light">Paid: NPR {child.feeSummary.paid}</Badge>
            <Badge color={child.feeSummary.due > 0 ? 'red' : 'green'} variant="light">Due: NPR {child.feeSummary.due}</Badge>
            <Button component={Link} to={`/fees?studentId=${child._id}`} variant="light" size="xs">Open billing</Button>
          </Group>
          <Tabs defaultValue="enrollment">
            <Tabs.List><Tabs.Tab value="enrollment">Enrollment history</Tabs.Tab><Tabs.Tab value="billing">Billing history</Tabs.Tab></Tabs.List>
            <Tabs.Panel value="enrollment" pt="sm">
              <Table>
                <Table.Thead><Table.Tr><Table.Th>Academic year</Table.Th><Table.Th>Class</Table.Th><Table.Th>Enrollment</Table.Th><Table.Th>Status</Table.Th><Table.Th>Date</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {child.enrollments.map((entry) => (
                    <Table.Tr key={entry._id}>
                      <Table.Td>{entry.academicYearId.name}</Table.Td>
                      <Table.Td>{entry.classId.className} - {entry.classId.section}</Table.Td>
                      <Table.Td tt="capitalize">{entry.enrollmentType}</Table.Td>
                      <Table.Td tt="capitalize">{entry.status}</Table.Td>
                      <Table.Td>{new Date(entry.enrollmentDate).toLocaleDateString()}</Table.Td>
                    </Table.Tr>
                  ))}
                  {child.enrollments.length === 0 && <Table.Tr><Table.Td colSpan={5}><Text c="dimmed">No enrollment history yet.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table>
            </Tabs.Panel>
            <Tabs.Panel value="billing" pt="sm">
              <Title order={5} mb="xs">Charges</Title>
              <Table>
                <Table.Thead><Table.Tr><Table.Th>Year</Table.Th><Table.Th>Charge</Table.Th><Table.Th>Month</Table.Th><Table.Th>Amount</Table.Th><Table.Th>Paid</Table.Th><Table.Th>Due</Table.Th><Table.Th>Status</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {child.feeCharges.map((fee) => (
                    <Table.Tr key={fee._id}>
                      <Table.Td>{fee.academicYearId?.name || '—'}</Table.Td>
                      <Table.Td tt="capitalize">{fee.category.replaceAll('_', ' ')}</Table.Td>
                      <Table.Td>{fee.month || '—'}</Table.Td>
                      <Table.Td>NPR {fee.amount}</Table.Td>
                      <Table.Td>NPR {fee.paidAmount}</Table.Td>
                      <Table.Td>NPR {fee.amount - fee.paidAmount}</Table.Td>
                      <Table.Td tt="capitalize">{fee.status}</Table.Td>
                    </Table.Tr>
                  ))}
                  {child.feeCharges.length === 0 && <Table.Tr><Table.Td colSpan={7}><Text c="dimmed">No charges recorded.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table>
              <Title order={5} mt="lg" mb="xs">Payment receipts</Title>
              <Table>
                <Table.Thead><Table.Tr><Table.Th>Date</Table.Th><Table.Th>Charge</Table.Th><Table.Th>Amount</Table.Th><Table.Th>Method</Table.Th><Table.Th>Receipt</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {child.feePayments.map((payment) => (
                    <Table.Tr key={payment._id}>
                      <Table.Td>{new Date(payment.paidAt).toLocaleDateString()}</Table.Td>
                      <Table.Td>{payment.feeId ? `${payment.feeId.category.replaceAll('_', ' ')}${payment.feeId.month ? ` · ${payment.feeId.month}` : ''}` : '—'}</Table.Td>
                      <Table.Td>NPR {payment.amount}</Table.Td>
                      <Table.Td>{payment.paymentMethod || '—'}</Table.Td>
                      <Table.Td>{payment.receiptNumber || '—'}</Table.Td>
                    </Table.Tr>
                  ))}
                  {child.feePayments.length === 0 && <Table.Tr><Table.Td colSpan={5}><Text c="dimmed">No payments recorded.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table>
            </Tabs.Panel>
          </Tabs>
        </Card>
      ))}

      <Modal opened={modalOpen} onClose={() => setModalOpen(false)} title="Link or add a student" centered size="lg">
        <Select label="Student record" value={mode} onChange={(value) => setMode(value === 'new' ? 'new' : 'existing')} data={[{ value: 'existing', label: 'Link an existing student' }, { value: 'new', label: 'Create a new student' }]} />
        {mode === 'existing' ? (
          <Select mt="md" label="Existing student" searchable required value={existingStudentId} onChange={setExistingStudentId}
            data={availableStudents.map((student) => ({ value: student._id, label: `${student.admissionNumber} - ${student.firstName} ${student.lastName}` }))} />
        ) : (
          <div className="form-grid" style={{ marginTop: 16 }}>
            <TextInput label="Student profile photo URL" placeholder="https://..." maxLength={500} value={studentForm.profileImage} onChange={(event) => setStudentForm({ ...studentForm, profileImage: event.currentTarget.value })} />
            <TextInput label="Admission number" required value={studentForm.admissionNumber} onChange={(event) => setStudentForm({ ...studentForm, admissionNumber: event.currentTarget.value })} />
            <TextInput label="First name" required value={studentForm.firstName} onChange={(event) => setStudentForm({ ...studentForm, firstName: event.currentTarget.value })} />
            <TextInput label="Middle name" value={studentForm.middleName} onChange={(event) => setStudentForm({ ...studentForm, middleName: event.currentTarget.value })} />
            <TextInput label="Last name" required value={studentForm.lastName} onChange={(event) => setStudentForm({ ...studentForm, lastName: event.currentTarget.value })} />
            <TextInput label="Student name in Nepali" value={studentForm.nameNepali} onChange={(event) => setStudentForm({ ...studentForm, nameNepali: event.currentTarget.value })} />
            <Select label="Gender" clearable value={studentForm.gender} onChange={(value) => setStudentForm({ ...studentForm, gender: value || '' })} data={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }, { value: 'other', label: 'Other' }]} />
            <TextInput label="Date of birth" type="date" value={studentForm.dateOfBirth} onChange={(event) => setStudentForm({ ...studentForm, dateOfBirth: event.currentTarget.value })} />
            {studentForm.dateOfBirth && <Text size="sm" c="dimmed">Nepali / BS: {formatNepaliDateFromEnglish(studentForm.dateOfBirth)}</Text>}
            <TextInput label="Address" value={studentForm.address} onChange={(event) => setStudentForm({ ...studentForm, address: event.currentTarget.value })} />
            <TextInput label="Currently lives with" value={studentForm.livesWith} maxLength={100} onChange={(event) => setStudentForm({ ...studentForm, livesWith: event.currentTarget.value })} />
            <Select label="Blood group" clearable value={studentForm.bloodGroup || null} onChange={(value) => setStudentForm({ ...studentForm, bloodGroup: value || '' })} data={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} />
            <TextInput label="Hobbies / interests" maxLength={500} value={studentForm.hobbies} onChange={(event) => setStudentForm({ ...studentForm, hobbies: event.currentTarget.value })} />
            <TextInput label="Physical health notes" maxLength={500} value={studentForm.physicalConditions} onChange={(event) => setStudentForm({ ...studentForm, physicalConditions: event.currentTarget.value })} />
            <TextInput label="Mental health / support notes" maxLength={500} value={studentForm.mentalHealthConditions} onChange={(event) => setStudentForm({ ...studentForm, mentalHealthConditions: event.currentTarget.value })} />
            <TextInput label="Permanent address" maxLength={250} value={studentForm.permanentAddress} onChange={(event) => setStudentForm({ ...studentForm, permanentAddress: event.currentTarget.value })} />
            <TextInput label="Temporary address" maxLength={250} value={studentForm.temporaryAddress} onChange={(event) => setStudentForm({ ...studentForm, temporaryAddress: event.currentTarget.value })} />
          </div>
        )}
        <Select mt="md" label="Relationship to student" required value={relationship} onChange={(value) => setRelationship(value || 'guardian')} data={relationshipOptions} />
        <Select mt="md" label="Academic year (optional)" clearable value={academicYearId} onChange={(value) => { setAcademicYearId(value); setClassId(null); }}
          data={years.filter((year) => year.status !== 'completed').map((year) => ({ value: year._id, label: year.name }))} />
        <Select mt="md" label="Class and section (optional)" clearable value={classId} onChange={setClassId}
          data={availableClasses.map((schoolClass) => ({ value: schoolClass._id, label: `${schoolClass.className} - ${schoolClass.section}` }))} />
        {classId && <NumberInput mt="md" label="Roll number in this class" min={1} value={studentForm.rollNumber || ''} onChange={(value) => setStudentForm({ ...studentForm, rollNumber: Number(value) || 0 })} />}
        {academicYearId && (
          <Select mt="md" label="Enrollment type" value={enrollmentType} onChange={(value) => setEnrollmentType(value || 'new')}
            data={[{ value: 'new', label: 'New admission' }, { value: 'continuing', label: 'Continuing' }, { value: 'transfer', label: 'Transfer in' }, { value: 'promotion', label: 'Promoted / upgraded' }, { value: 'repetition', label: 'Repeating / failed' }, { value: 'downgrade', label: 'Downgraded' }]} />
        )}
        <Checkbox mt="md" label="Set as primary contact for this student" checked={isPrimaryContact} onChange={(event) => setIsPrimaryContact(event.currentTarget.checked)} />
        <Textarea mt="md" label="Relationship or enrollment notes" maxLength={500} value={remarks} onChange={(event) => setRemarks(event.currentTarget.value)} />
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button loading={loading} disabled={!canAdd || (Boolean(classId) !== Boolean(academicYearId))} onClick={() => void addChild()}>
            {mode === 'new' ? 'Create and link student' : 'Link student'}
          </Button>
        </Group>
      </Modal>
      <Modal opened={editProfileOpen} onClose={() => setEditProfileOpen(false)} title="Edit parent and family details" centered>
        <div className="form-grid">
          <TextInput label="Profile photo URL" placeholder="https://..." maxLength={500} value={profileForm.profileImage} onChange={(event) => setProfileForm({ ...profileForm, profileImage: event.currentTarget.value })} />
          <TextInput label="Parent / guardian name" required value={profileForm.displayName} onChange={(event) => setProfileForm({ ...profileForm, displayName: event.currentTarget.value })} />
          <TextInput label="Parent / guardian name in Nepali" value={profileForm.displayNameNepali} onChange={(event) => setProfileForm({ ...profileForm, displayNameNepali: event.currentTarget.value })} />
          <TextInput label="Parent phone" value={profileForm.phoneNumber} onChange={(event) => setProfileForm({ ...profileForm, phoneNumber: event.currentTarget.value })} />
          <TextInput label="Occupation" value={profileForm.occupation} onChange={(event) => setProfileForm({ ...profileForm, occupation: event.currentTarget.value })} />
          <TextInput label="Employer / organization" value={profileForm.employerName} onChange={(event) => setProfileForm({ ...profileForm, employerName: event.currentTarget.value })} />
          <TextInput label="Workplace address" value={profileForm.workplaceAddress} onChange={(event) => setProfileForm({ ...profileForm, workplaceAddress: event.currentTarget.value })} />
          <TextInput label="Permanent address" value={profileForm.permanentAddress} onChange={(event) => setProfileForm({ ...profileForm, permanentAddress: event.currentTarget.value })} />
          <TextInput label="Temporary address" value={profileForm.temporaryAddress} onChange={(event) => setProfileForm({ ...profileForm, temporaryAddress: event.currentTarget.value })} />
          <TextInput label="Spouse / relative name" value={profileForm.spouseName} onChange={(event) => setProfileForm({ ...profileForm, spouseName: event.currentTarget.value })} />
          <TextInput label="Spouse / relative phone" value={profileForm.spousePhoneNumber} onChange={(event) => setProfileForm({ ...profileForm, spousePhoneNumber: event.currentTarget.value })} />
          <TextInput label="Spouse occupation" value={profileForm.spouseOccupation} onChange={(event) => setProfileForm({ ...profileForm, spouseOccupation: event.currentTarget.value })} />
          <TextInput label="Spouse employer / organization" value={profileForm.spouseEmployerName} onChange={(event) => setProfileForm({ ...profileForm, spouseEmployerName: event.currentTarget.value })} />
          <TextInput label="Spouse workplace address" value={profileForm.spouseWorkplaceAddress} onChange={(event) => setProfileForm({ ...profileForm, spouseWorkplaceAddress: event.currentTarget.value })} />
        </div>
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={() => setEditProfileOpen(false)}>Cancel</Button>
          <Button loading={loading} disabled={!profileForm.displayName.trim()} onClick={() => void saveParentDetails()}>Save details</Button>
        </Group>
      </Modal>
    </div>
  );
}
