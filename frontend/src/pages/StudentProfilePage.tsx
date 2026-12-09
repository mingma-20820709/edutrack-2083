import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Avatar, Badge, Button, Card, Divider, Group, Modal, NumberInput, Select, SimpleGrid, Table, Tabs, Text, TextInput, Textarea, Title } from '@mantine/core';
import { IconArrowLeft } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { formatDualCalendarDate, formatNepaliDateFromEnglish } from '../lib/calendarDates';
import type { Student } from '../types';
import type { PaginatedResponse, User } from '../types';
import { useAuth } from '../lib/useAuth';

interface RelativeStudent {
  _id: string;
  admissionNumber: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  status: string;
  relationship: string;
  profileImage?: string;
  currentClassId?: { className: string; section: string; academicYear?: string } | string;
}

interface StudentParentLink {
  _id: string;
  relationship: string;
  isPrimaryContact: boolean;
  parentUserId: {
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
  };
  relatedStudents: RelativeStudent[];
}

interface StudentEnrollment {
  _id: string;
  academicYearId: { name: string };
  classId: { className: string; section: string };
  enrollmentType: string;
  status: string;
  enrollmentDate: string;
  completionDate?: string;
  remarks?: string;
}

interface StudentFee {
  _id: string;
  category: string;
  month?: string;
  amount: number;
  paidAmount: number;
  status: string;
  description?: string;
  academicYearId?: { name: string };
}

interface StudentFeePayment {
  _id: string;
  amount: number;
  paidAt: string;
  paymentMethod?: string;
  receiptNumber?: string;
  remarks?: string;
  feeId?: { category: string; month?: string };
  receivedBy?: string | { displayName?: string; username?: string };
}

interface StudentProfile extends Student {
  dateOfBirth?: string;
  address?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  bloodGroup?: string;
  hobbies?: string;
  physicalConditions?: string;
  mentalHealthConditions?: string;
  permanentAddress?: string;
  temporaryAddress?: string;
  admissionDate?: string;
  parentLinks: StudentParentLink[];
  enrollments: StudentEnrollment[];
  feeSummary: { total: number; paid: number; due: number };
  feeCharges: StudentFee[];
  feePayments: StudentFeePayment[];
  currentClassId?: { _id: string; className: string; section: string; academicYear: string } | string;
}

function errorText(error: unknown) {
  const response = error as { response?: { data?: { message?: string } } };
  return response.response?.data?.message || 'Unknown error';
}

export function StudentProfilePage() {
  const { studentId = '' } = useParams();
  const { user } = useAuth();
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [parentOptions, setParentOptions] = useState<Array<User & { displayName?: string; phoneNumber?: string }>>([]);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsForm, setDetailsForm] = useState({
    profileImage: '',
    rollNumber: 0,
    address: '',
    permanentAddress: '',
    temporaryAddress: '',
    bloodGroup: '',
    hobbies: '',
    physicalConditions: '',
    mentalHealthConditions: '',
    nameNepali: '',
    gender: '',
    dateOfBirth: '',
    livesWith: '',
  });
  const [parentId, setParentId] = useState<string | null>(null);
  const [relationship, setRelationship] = useState<string | null>('guardian');
  const [linking, setLinking] = useState(false);

  useEffect(() => {
    let active = true;
    void api.get<StudentProfile>(`/students/${studentId}`)
      .then(({ data }) => {
        if (active) setStudent(data);
      })
      .catch((error: unknown) => {
        if (!active) return;
        notifications.show({ title: 'Could not load student profile', message: errorText(error), color: 'red' });
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  const openLinkModal = async () => {
    try {
      const { data } = await api.get<PaginatedResponse<User & { displayName?: string; phoneNumber?: string }>>('/parent-students/parents', {
        params: { page: 1, limit: 100 },
      });
      setParentOptions(data.data);
      setParentId(null);
      setLinkModalOpen(true);
    } catch (error: unknown) {
      notifications.show({ title: 'Could not load parents', message: errorText(error), color: 'red' });
    }
  };

  const linkParent = async () => {
    if (!parentId || !relationship) return;
    setLinking(true);
    try {
      await api.post(`/parent-students/parent/${parentId}/students`, {
        existingStudentId: studentId,
        relationship,
      });
      const { data } = await api.get<StudentProfile>(`/students/${studentId}`);
      setStudent(data);
      setLinkModalOpen(false);
      notifications.show({ title: 'Family connection added', message: 'Parent and student profiles are now linked.', color: 'green' });
    } catch (error: unknown) {
      notifications.show({ title: 'Could not link parent', message: errorText(error), color: 'red' });
    } finally {
      setLinking(false);
    }
  };

  const openDetailsEditor = () => {
    if (!student) return;
    setDetailsForm({
      profileImage: student.profileImage || '',
      rollNumber: student.rollNumber || 0,
      address: student.address || '',
      permanentAddress: student.permanentAddress || '',
      temporaryAddress: student.temporaryAddress || '',
      bloodGroup: student.bloodGroup || '',
      hobbies: student.hobbies || '',
      physicalConditions: student.physicalConditions || '',
      mentalHealthConditions: student.mentalHealthConditions || '',
      nameNepali: student.nameNepali || '',
      gender: student.gender || '',
      dateOfBirth: student.dateOfBirth ? new Date(student.dateOfBirth).toISOString().slice(0, 10) : '',
      livesWith: student.livesWith || '',
    });
    setEditModalOpen(true);
  };

  const saveStudentDetails = async () => {
    setSavingDetails(true);
    try {
      const { data } = await api.patch<StudentProfile>(`/students/${studentId}`, {
        ...detailsForm,
        rollNumber: detailsForm.rollNumber || undefined,
        gender: detailsForm.gender || undefined,
        dateOfBirth: detailsForm.dateOfBirth || undefined,
        bloodGroup: detailsForm.bloodGroup || null,
      });
      setStudent(data);
      setEditModalOpen(false);
      notifications.show({ title: 'Student details saved', message: 'Health, interests, and address details were updated.', color: 'green' });
    } catch (error: unknown) {
      notifications.show({ title: 'Could not save student details', message: errorText(error), color: 'red' });
    } finally {
      setSavingDetails(false);
    }
  };

  if (!student) return <div className="page"><Text c="dimmed">Loading student profile…</Text></div>;

  const className = student.currentClassId && typeof student.currentClassId === 'object'
    ? `${student.currentClassId.className} - ${student.currentClassId.section} (${student.currentClassId.academicYear})`
    : 'Not assigned';

  return (
    <div className="page">
      <Button component={Link} to="/students" variant="subtle" leftSection={<IconArrowLeft size={16} />} px={0}>All students</Button>
      <Group justify="space-between" align="flex-start" mt="md">
        <Group align="center" gap="lg">
          <Avatar src={student.profileImage} radius="xl" size={96} color="violet">
            {student.firstName[0]}{student.lastName[0]}
          </Avatar>
          <div>
            <Text c="dimmed" size="sm">Student profile · {student.admissionNumber}</Text>
            <Title order={2}>{student.firstName} {student.middleName ? `${student.middleName} ` : ''}{student.lastName}</Title>
            {student.nameNepali && <Text>{student.nameNepali}</Text>}
            <Text c="dimmed">{className}</Text>
          </div>
        </Group>
        <Group>
          <Badge size="lg" variant="light" tt="capitalize">{student.status}</Badge>
          {user?.role === 'admin' && <Button variant="light" onClick={openDetailsEditor}>Edit student details</Button>}
          {user?.role === 'admin' && <Button variant="light" onClick={() => void openLinkModal()}>Link parent / relative</Button>}
        </Group>
      </Group>

      <Group mt="lg" mb="xl">
        <Badge size="lg" variant="light" color="blue">Total fees NPR {student.feeSummary.total}</Badge>
        <Badge size="lg" variant="light" color="teal">Paid NPR {student.feeSummary.paid}</Badge>
        <Badge size="lg" variant="light" color={student.feeSummary.due > 0 ? 'red' : 'green'}>Due NPR {student.feeSummary.due}</Badge>
        <Button component={Link} to={`/fees?studentId=${student._id}`} variant="light" size="xs">Manage billing</Button>
      </Group>

      <Tabs defaultValue="family">
        <Tabs.List>
          <Tabs.Tab value="personal">Personal details</Tabs.Tab>
          <Tabs.Tab value="family">Parents and relatives</Tabs.Tab>
          <Tabs.Tab value="enrollment">Enrollment history</Tabs.Tab>
          <Tabs.Tab value="fees">Billing history</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="personal" pt="lg">
          <Table>
            <Table.Tbody>
              <Table.Tr><Table.Th>Gender</Table.Th><Table.Td tt="capitalize">{student.gender || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Date of birth</Table.Th><Table.Td>{formatDualCalendarDate(student.dateOfBirth)}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Admission date</Table.Th><Table.Td>{student.admissionDate ? new Date(student.admissionDate).toLocaleDateString() : 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Current class / section / roll</Table.Th><Table.Td>{className} · Roll {student.rollNumber ?? 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Address</Table.Th><Table.Td>{student.address || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Permanent address</Table.Th><Table.Td>{student.permanentAddress || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Temporary address</Table.Th><Table.Td>{student.temporaryAddress || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Currently lives with</Table.Th><Table.Td>{student.livesWith || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Blood group</Table.Th><Table.Td>{student.bloodGroup || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Hobbies / interests</Table.Th><Table.Td>{student.hobbies || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Physical health notes</Table.Th><Table.Td>{student.physicalConditions || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Mental health notes</Table.Th><Table.Td>{student.mentalHealthConditions || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Guardian record</Table.Th><Table.Td>{student.guardianName || 'Not recorded'}{student.guardianNameNepali ? ` · ${student.guardianNameNepali}` : ''}{student.guardianPhone ? ` · ${student.guardianPhone}` : ''}{student.guardianEmail ? ` · ${student.guardianEmail}` : ''}</Table.Td></Table.Tr>
            </Table.Tbody>
          </Table>
        </Tabs.Panel>
        <Tabs.Panel value="family" pt="lg">
          {student.parentLinks.length === 0 && (
            <Card className="family-empty-card" padding="xl" radius="lg" withBorder>
              <Text fw={700}>No linked family profiles yet</Text>
              <Text size="sm" c="dimmed" mt={4}>
                {student.guardianName
                  ? `Guardian on record: ${student.guardianName}${student.guardianPhone ? ` · ${student.guardianPhone}` : ''}. Link a parent or relative account to see a full family profile here.`
                  : 'Link a parent or relative account to build this student’s family network.'}
              </Text>
            </Card>
          )}
          {student.parentLinks.map((link) => (
            <Card className="family-relative-card" key={link._id} mb="lg" padding="lg" radius="lg" withBorder>
              <Group justify="space-between" align="flex-start" wrap="wrap">
                <Group align="center" wrap="nowrap">
                  <Avatar src={link.parentUserId.profileImage} radius="xl" size={82} className="family-profile-avatar" color="indigo">
                    {(link.parentUserId.displayName || link.parentUserId.username || 'P').slice(0, 2).toUpperCase()}
                  </Avatar>
                  <div>
                    <Button component={Link} to={`/parents/${link.parentUserId._id}`} variant="subtle" px={0} size="lg">
                      {link.parentUserId.displayName || link.parentUserId.username || 'Parent / relative'}
                    </Button>
                    {link.parentUserId.displayNameNepali && <Text size="sm" c="dimmed">{link.parentUserId.displayNameNepali}</Text>}
                    <Group gap="xs">
                      <Badge variant="light" color="violet" tt="capitalize">{link.relationship.replaceAll('_', ' ')}</Badge>
                      {link.isPrimaryContact && <Badge variant="light" color="teal">Primary contact</Badge>}
                    </Group>
                  </div>
                </Group>
                <Button component={Link} to={`/parents/${link.parentUserId._id}`} variant="light" size="sm">View family profile</Button>
              </Group>

              <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} mt="lg" spacing="md">
                <div className="family-detail-tile">
                  <Text size="xs" c="dimmed" fw={700}>CONTACT</Text>
                  <Text size="sm" fw={600} mt={6}>{link.parentUserId.phoneNumber || 'Phone not recorded'}</Text>
                  <Text size="sm" c="dimmed" lineClamp={1}>{link.parentUserId.email || 'Email not recorded'}</Text>
                </div>
                <div className="family-detail-tile">
                  <Text size="xs" c="dimmed" fw={700}>WORK</Text>
                  <Text size="sm" fw={600} mt={6}>{link.parentUserId.occupation || 'Occupation not recorded'}</Text>
                  <Text size="sm" c="dimmed">{link.parentUserId.employerName || 'Employer not recorded'}</Text>
                  {link.parentUserId.workplaceAddress && <Text size="xs" c="dimmed" mt={4}>{link.parentUserId.workplaceAddress}</Text>}
                </div>
                <div className="family-detail-tile">
                  <Text size="xs" c="dimmed" fw={700}>HOME & FAMILY</Text>
                  <Text size="sm" fw={600} mt={6}>Permanent: {link.parentUserId.permanentAddress || 'Not recorded'}</Text>
                  <Text size="sm" c="dimmed">Temporary: {link.parentUserId.temporaryAddress || 'Not recorded'}</Text>
                  {link.parentUserId.spouseName && (
                    <Text size="xs" c="dimmed" mt={4}>
                      Spouse: {link.parentUserId.spouseName}{link.parentUserId.spousePhoneNumber ? ` · ${link.parentUserId.spousePhoneNumber}` : ''}
                    </Text>
                  )}
                  {link.parentUserId.spouseOccupation && (
                    <Text size="xs" c="dimmed" mt={2}>
                      Spouse work: {link.parentUserId.spouseOccupation}{link.parentUserId.spouseEmployerName ? ` · ${link.parentUserId.spouseEmployerName}` : ''}
                    </Text>
                  )}
                </div>
              </SimpleGrid>

              {link.relatedStudents.length > 0 && (
                <div className="family-network">
                  <Divider my="lg" />
                  <Text fw={700} size="sm" mb="sm">Connected students in this family</Text>
                  <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                    {link.relatedStudents.map((relative) => (
                      <Card className="family-network-card" key={relative._id} padding="sm" radius="md" withBorder>
                        <Group wrap="nowrap">
                          <Avatar src={relative.profileImage} radius="xl" color="violet">
                            {relative.firstName[0]}{relative.lastName[0]}
                          </Avatar>
                          <div style={{ minWidth: 0 }}>
                            <Button component={Link} to={`/students/${relative._id}`} variant="subtle" size="compact-sm" px={0}>
                              {relative.firstName} {relative.middleName ? `${relative.middleName} ` : ''}{relative.lastName}
                            </Button>
                            <Text size="xs" c="dimmed">{relative.admissionNumber} · {relative.relationship}</Text>
                          </div>
                          <Badge size="xs" variant="light" tt="capitalize" ml="auto">{relative.status}</Badge>
                        </Group>
                      </Card>
                    ))}
                  </SimpleGrid>
                </div>
              )}
            </Card>
          ))}
        </Tabs.Panel>
        <Tabs.Panel value="enrollment" pt="lg">
          <Table.ScrollContainer minWidth={720}>
            <Table>
              <Table.Thead><Table.Tr><Table.Th>Year</Table.Th><Table.Th>Class</Table.Th><Table.Th>Enrollment type</Table.Th><Table.Th>Status</Table.Th><Table.Th>Start</Table.Th><Table.Th>End</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                {student.enrollments.map((entry) => (
                  <Table.Tr key={entry._id}>
                    <Table.Td>{entry.academicYearId.name}</Table.Td>
                    <Table.Td>{entry.classId.className} - {entry.classId.section}</Table.Td>
                    <Table.Td tt="capitalize">{entry.enrollmentType}</Table.Td>
                    <Table.Td tt="capitalize">{entry.status}</Table.Td>
                    <Table.Td>{new Date(entry.enrollmentDate).toLocaleDateString()}</Table.Td>
                    <Table.Td>{entry.completionDate ? new Date(entry.completionDate).toLocaleDateString() : '—'}</Table.Td>
                  </Table.Tr>
                ))}
                {student.enrollments.length === 0 && <Table.Tr><Table.Td colSpan={6}><Text c="dimmed">No enrollment history.</Text></Table.Td></Table.Tr>}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Tabs.Panel>
        <Tabs.Panel value="fees" pt="lg">
          <Table.ScrollContainer minWidth={720}>
            <Table>
              <Table.Thead><Table.Tr><Table.Th>Academic year</Table.Th><Table.Th>Charge</Table.Th><Table.Th>Month</Table.Th><Table.Th>Amount</Table.Th><Table.Th>Paid</Table.Th><Table.Th>Due</Table.Th><Table.Th>Status</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                {student.feeCharges.map((fee) => (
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
                {student.feeCharges.length === 0 && <Table.Tr><Table.Td colSpan={7}><Text c="dimmed">No charges recorded.</Text></Table.Td></Table.Tr>}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          <Title order={4} mt="xl" mb="sm">Payment receipts</Title>
          <Table.ScrollContainer minWidth={720}>
            <Table>
              <Table.Thead><Table.Tr><Table.Th>Date</Table.Th><Table.Th>Charge</Table.Th><Table.Th>Amount</Table.Th><Table.Th>Method</Table.Th><Table.Th>Receipt</Table.Th><Table.Th>Received by</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                {student.feePayments.map((payment) => (
                  <Table.Tr key={payment._id}>
                    <Table.Td>{new Date(payment.paidAt).toLocaleString()}</Table.Td>
                    <Table.Td>{payment.feeId ? `${payment.feeId.category.replaceAll('_', ' ')}${payment.feeId.month ? ` · ${payment.feeId.month}` : ''}` : '—'}</Table.Td>
                    <Table.Td>NPR {payment.amount}</Table.Td>
                    <Table.Td>{payment.paymentMethod || '—'}</Table.Td>
                    <Table.Td>{payment.receiptNumber || '—'}</Table.Td>
                    <Table.Td>{typeof payment.receivedBy === 'object' ? payment.receivedBy.displayName || payment.receivedBy.username || '—' : '—'}</Table.Td>
                  </Table.Tr>
                ))}
                {student.feePayments.length === 0 && <Table.Tr><Table.Td colSpan={6}><Text c="dimmed">No payments recorded.</Text></Table.Td></Table.Tr>}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Tabs.Panel>
      </Tabs>
      <Modal opened={linkModalOpen} onClose={() => setLinkModalOpen(false)} title="Link parent or relative" centered>
        <Select label="Parent / guardian account" searchable required value={parentId} onChange={setParentId}
          data={parentOptions.map((parent) => ({
            value: parent._id,
            label: `${parent.displayName || parent.username || 'Parent'}${parent.phoneNumber ? ` · ${parent.phoneNumber}` : ''}`,
          }))} />
        <Select mt="md" label="Relationship to student" required value={relationship} onChange={setRelationship}
          data={[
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
          ]} />
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={() => setLinkModalOpen(false)}>Cancel</Button>
          <Button loading={linking} disabled={!parentId || !relationship} onClick={() => void linkParent()}>Link relative</Button>
        </Group>
      </Modal>
      <Modal opened={editModalOpen} onClose={() => setEditModalOpen(false)} title="Edit student details" centered size="lg">
        <TextInput label="Name in Nepali" value={detailsForm.nameNepali} onChange={(event) => setDetailsForm({ ...detailsForm, nameNepali: event.currentTarget.value })} />
        <Select label="Gender" mt="md" clearable value={detailsForm.gender || null} onChange={(value) => setDetailsForm({ ...detailsForm, gender: value || '' })} data={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }, { value: 'other', label: 'Other' }]} />
        <TextInput label="Date of birth (English / AD)" type="date" mt="md" value={detailsForm.dateOfBirth} onChange={(event) => setDetailsForm({ ...detailsForm, dateOfBirth: event.currentTarget.value })} />
        {detailsForm.dateOfBirth && <Text size="sm" c="dimmed" mt={4}>Nepali / BS: {formatNepaliDateFromEnglish(detailsForm.dateOfBirth)}</Text>}
        <TextInput label="Currently lives with" mt="md" maxLength={100} value={detailsForm.livesWith} onChange={(event) => setDetailsForm({ ...detailsForm, livesWith: event.currentTarget.value })} />
        <TextInput label="Profile photo URL" placeholder="https://..." maxLength={500} value={detailsForm.profileImage} onChange={(event) => setDetailsForm({ ...detailsForm, profileImage: event.currentTarget.value })} />
        <NumberInput label="Current roll number" min={1} value={detailsForm.rollNumber || ''} onChange={(value) => setDetailsForm({ ...detailsForm, rollNumber: Number(value) || 0 })} />
        <Select label="Blood group" clearable value={detailsForm.bloodGroup || null} onChange={(value) => setDetailsForm({ ...detailsForm, bloodGroup: value || '' })}
          data={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} />
        <Textarea label="Hobbies / interests" mt="md" maxLength={500} value={detailsForm.hobbies} onChange={(event) => setDetailsForm({ ...detailsForm, hobbies: event.currentTarget.value })} />
        <Textarea label="Permanent physical health notes" mt="md" maxLength={500} value={detailsForm.physicalConditions} onChange={(event) => setDetailsForm({ ...detailsForm, physicalConditions: event.currentTarget.value })} />
        <Textarea label="Mental health / support notes" mt="md" maxLength={500} value={detailsForm.mentalHealthConditions} onChange={(event) => setDetailsForm({ ...detailsForm, mentalHealthConditions: event.currentTarget.value })} />
        <TextInput label="Current address" mt="md" maxLength={250} value={detailsForm.address} onChange={(event) => setDetailsForm({ ...detailsForm, address: event.currentTarget.value })} />
        <TextInput label="Permanent address" mt="md" maxLength={250} value={detailsForm.permanentAddress} onChange={(event) => setDetailsForm({ ...detailsForm, permanentAddress: event.currentTarget.value })} />
        <TextInput label="Temporary address" mt="md" maxLength={250} value={detailsForm.temporaryAddress} onChange={(event) => setDetailsForm({ ...detailsForm, temporaryAddress: event.currentTarget.value })} />
        <Group justify="flex-end" mt="xl">
          <Button variant="default" onClick={() => setEditModalOpen(false)}>Cancel</Button>
          <Button loading={savingDetails} onClick={() => void saveStudentDetails()}>Save details</Button>
        </Group>
      </Modal>
    </div>
  );
}
