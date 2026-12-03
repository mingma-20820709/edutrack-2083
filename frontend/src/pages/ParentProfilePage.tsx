import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Checkbox,
  Group,
  Modal,
  Select,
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
  admissionNumber: '',
  firstName: '',
  middleName: '',
  lastName: '',
  gender: '',
  dateOfBirth: '',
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
    displayName: '',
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
      displayName: data.parent.displayName || '',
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
      void Promise.all([
        loadProfile(),
        api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 100 } }),
        api.get<PaginatedResponse<AcademicYear>>('/academic-years', { params: { page: 1, limit: 100 } }),
        api.get<PaginatedResponse<SchoolClass>>('/classes', { params: { page: 1, limit: 100, isActive: true } }),
      ]).then(([, studentResponse, yearResponse, classResponse]) => {
        setStudents(studentResponse.data.data);
        setYears(yearResponse.data.data);
        setClasses(classResponse.data.data);
      }).catch((error: unknown) => {
        notifications.show({ title: 'Could not load family profile', message: errorText(error), color: 'red' });
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadProfile]);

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
        <div>
          <Button component={Link} to="/parents" variant="subtle" leftSection={<IconArrowLeft size={16} />} px={0}>All parents</Button>
          <Text c="dimmed" size="sm" mt="sm">Family profile</Text>
          <Title order={2}>{profile.parent.displayName || profile.parent.username || 'Parent / guardian'}</Title>
          <Text c="dimmed">{profile.parent.email || 'No email'}{profile.parent.phoneNumber ? ` · ${profile.parent.phoneNumber}` : ''}</Text>
        </div>
        <Group>
          {user?.role === 'admin' && <Button variant="light" onClick={() => setEditProfileOpen(true)}>Edit family details</Button>}
          {isAdmin && <Button leftSection={<IconPlus size={18} />} onClick={() => setModalOpen(true)}>Link or add student</Button>}
        </Group>
      </Group>

      <Group mt="lg" mb="xl">
        <Badge size="lg" variant="light" color={profile.parent.isActive ? 'teal' : 'gray'}>{profile.parent.isActive ? 'Active account' : 'Inactive account'}</Badge>
        <Badge size="lg" variant="light">{profile.children.length} linked students</Badge>
        {profile.spouse && <Badge size="lg" variant="light" color="violet">{profile.spouse.relationship}: {profile.spouse.name}</Badge>}
      </Group>

      <Title order={4} mb="sm">Students and family connections</Title>
      {profile.children.length === 0 && <Text c="dimmed" mb="md">No students are linked to this parent yet.</Text>}
      {profile.children.map((child) => (
        <div className="table-card" key={child._id} style={{ marginBottom: 16, padding: 18 }}>
          <Group justify="space-between" align="flex-start">
            <div>
              <Button component={Link} to={`/students/${child._id}`} variant="subtle" px={0} size="lg">
                {child.firstName} {child.middleName ? `${child.middleName} ` : ''}{child.lastName}
              </Button>
              <Text size="sm" c="dimmed">{child.admissionNumber} · {child.gender || 'Gender not set'} · {child.status}</Text>
              <Text size="sm" mt="xs">
                Current class: {typeof child.currentClassId === 'object' ? `${child.currentClassId.className} - ${child.currentClassId.section}` : 'Not assigned'}
              </Text>
            </div>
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
          <Group mt="md" mb="md">
            <Badge color="blue" variant="light">Fees: NPR {child.feeSummary.total}</Badge>
            <Badge color="teal" variant="light">Paid: NPR {child.feeSummary.paid}</Badge>
            <Badge color={child.feeSummary.due > 0 ? 'red' : 'green'} variant="light">Due: NPR {child.feeSummary.due}</Badge>
            <Button component={Link} to={`/fees?studentId=${child._id}`} variant="light" size="xs">Open billing</Button>
          </Group>
          <Tabs defaultValue="enrollment">
            <Tabs.List><Tabs.Tab value="enrollment">Enrollment history</Tabs.Tab><Tabs.Tab value="billing">Billing history</Tabs.Tab><Tabs.Tab value="contacts">Family contacts</Tabs.Tab></Tabs.List>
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
            <Tabs.Panel value="contacts" pt="sm">
              <Group>
                <Text size="sm">Parent: {profile.parent.displayName || profile.parent.username}</Text>
                {profile.parent.phoneNumber && <Text size="sm">Phone: {profile.parent.phoneNumber}</Text>}
                {profile.parent.occupation && <Text size="sm">Job: {profile.parent.occupation}</Text>}
                {profile.parent.employerName && <Text size="sm">Employer: {profile.parent.employerName}</Text>}
                {profile.parent.workplaceAddress && <Text size="sm">Workplace: {profile.parent.workplaceAddress}</Text>}
                {profile.parent.permanentAddress && <Text size="sm">Permanent: {profile.parent.permanentAddress}</Text>}
                {profile.parent.temporaryAddress && <Text size="sm">Temporary: {profile.parent.temporaryAddress}</Text>}
                {profile.spouse && <Text size="sm">{profile.spouse.relationship}: {profile.spouse.name}{profile.spouse.phoneNumber ? ` (${profile.spouse.phoneNumber})` : ''}</Text>}
                {profile.parent.spouseOccupation && <Text size="sm">Spouse job: {profile.parent.spouseOccupation}</Text>}
                {profile.parent.spouseEmployerName && <Text size="sm">Spouse employer: {profile.parent.spouseEmployerName}</Text>}
                {profile.parent.spouseWorkplaceAddress && <Text size="sm">Spouse workplace: {profile.parent.spouseWorkplaceAddress}</Text>}
              </Group>
            </Tabs.Panel>
          </Tabs>
        </div>
      ))}

      <Modal opened={modalOpen} onClose={() => setModalOpen(false)} title="Link or add a student" centered size="lg">
        <Select label="Student record" value={mode} onChange={(value) => setMode(value === 'new' ? 'new' : 'existing')} data={[{ value: 'existing', label: 'Link an existing student' }, { value: 'new', label: 'Create a new student' }]} />
        {mode === 'existing' ? (
          <Select mt="md" label="Existing student" searchable required value={existingStudentId} onChange={setExistingStudentId}
            data={availableStudents.map((student) => ({ value: student._id, label: `${student.admissionNumber} - ${student.firstName} ${student.lastName}` }))} />
        ) : (
          <div className="form-grid" style={{ marginTop: 16 }}>
            <TextInput label="Admission number" required value={studentForm.admissionNumber} onChange={(event) => setStudentForm({ ...studentForm, admissionNumber: event.currentTarget.value })} />
            <TextInput label="First name" required value={studentForm.firstName} onChange={(event) => setStudentForm({ ...studentForm, firstName: event.currentTarget.value })} />
            <TextInput label="Middle name" value={studentForm.middleName} onChange={(event) => setStudentForm({ ...studentForm, middleName: event.currentTarget.value })} />
            <TextInput label="Last name" required value={studentForm.lastName} onChange={(event) => setStudentForm({ ...studentForm, lastName: event.currentTarget.value })} />
            <Select label="Gender" clearable value={studentForm.gender} onChange={(value) => setStudentForm({ ...studentForm, gender: value || '' })} data={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }, { value: 'other', label: 'Other' }]} />
            <TextInput label="Date of birth" type="date" value={studentForm.dateOfBirth} onChange={(event) => setStudentForm({ ...studentForm, dateOfBirth: event.currentTarget.value })} />
            <TextInput label="Address" value={studentForm.address} onChange={(event) => setStudentForm({ ...studentForm, address: event.currentTarget.value })} />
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
          <TextInput label="Parent / guardian name" required value={profileForm.displayName} onChange={(event) => setProfileForm({ ...profileForm, displayName: event.currentTarget.value })} />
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
