import { useEffect, useState } from 'react';
import { Avatar, Badge, Card, Divider, Group, Loader, Modal, SimpleGrid, Stack, Table, Tabs, Text, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { formatDualCalendarDate } from '../lib/calendarDates';
import type { Student } from '../types';

interface StudentProfile extends Student {
  dateOfBirth?: string;
  address?: string;
  guardianName?: string;
  guardianNameNepali?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  bloodGroup?: string;
  hobbies?: string;
  physicalConditions?: string;
  mentalHealthConditions?: string;
  permanentAddress?: string;
  temporaryAddress?: string;
  livesWith?: string;
  admissionDate?: string;
  parentLinks: Array<{
    _id: string;
    relationship: string;
    isPrimaryContact: boolean;
    parentUserId: {
      displayName?: string;
      displayNameNepali?: string;
      username?: string;
      email?: string;
      phoneNumber?: string;
      occupation?: string;
      employerName?: string;
      profileImage?: string;
    };
  }>;
  enrollments: Array<{
    _id: string;
    academicYearId: { name: string };
    classId: { className: string; section: string };
    enrollmentType: string;
    status: string;
    enrollmentDate: string;
    completionDate?: string;
    remarks?: string;
  }>;
  feeSummary: { total: number; paid: number; due: number };
  feeCharges: Array<{
    _id: string;
    category: string;
    month?: string;
    amount: number;
    paidAmount: number;
    status: string;
    academicYearId?: { name: string };
  }>;
  feePayments: Array<{
    _id: string;
    amount: number;
    paidAt: string;
    paymentMethod?: string;
    receiptNumber?: string;
  }>;
  currentClassId?: { _id: string; className: string; section: string; academicYear?: string } | string | null;
}

interface Props {
  studentId: string | null;
  onClose: () => void;
}

function errorText(error: unknown) {
  const response = error as { response?: { data?: { message?: string } } };
  return response.response?.data?.message || 'Could not load the student profile.';
}

export function StudentProfileModal({ studentId, onClose }: Props) {
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!studentId) {
      setStudent(null);
      return;
    }
    let active = true;
    setStudent(null);
    setLoading(true);
    void api.get<StudentProfile>(`/students/${studentId}`)
      .then(({ data }) => { if (active) setStudent(data); })
      .catch((error: unknown) => {
        if (active) notifications.show({ title: 'Could not load student profile', message: errorText(error), color: 'red' });
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [studentId]);

  const className = student?.currentClassId && typeof student.currentClassId === 'object'
    ? `${student.currentClassId.className} - ${student.currentClassId.section}${student.currentClassId.academicYear ? ` (${student.currentClassId.academicYear})` : ''}`
    : 'Not assigned';

  return (
    <Modal
      opened={Boolean(studentId)}
      onClose={onClose}
      title="Student profile"
      centered
      size="xl"
      padding="lg"
      overlayProps={{ backgroundOpacity: 0.45, blur: 3 }}
      transitionProps={{ transition: 'slide-down', duration: 250 }}
      classNames={{ content: 'student-profile-modal', body: 'student-profile-modal__body' }}
      styles={{
        content: { display: 'flex', flexDirection: 'column', maxHeight: '90dvh', overflow: 'hidden' },
        header: { flex: '0 0 auto', padding: '18px 22px', borderBottom: '1px solid var(--edu-border)' },
        title: { color: 'var(--edu-text)', fontWeight: 700, letterSpacing: '-0.02em' },
        body: { minHeight: 0, overflowY: 'auto', padding: '20px 22px 24px', overscrollBehavior: 'contain' },
        close: { color: 'var(--edu-text)' },
      }}
    >
      {loading && <Group justify="center" py="xl"><Loader /><Text c="dimmed">Loading student profile…</Text></Group>}
      {!loading && student && <Stack gap="md">
        <Card className="student-profile-hero" withBorder radius="lg" p="md" mb="lg">
        <Group align="center" gap="md" wrap="nowrap">
          <Avatar src={student.profileImage} radius="xl" size={76} color="violet">
            {student.firstName[0]}{student.lastName[0]}
          </Avatar>
          <div style={{ minWidth: 0, flex: 1 }}>
            <Text size="xs" c="dimmed">Admission no. {student.admissionNumber}</Text>
            <Title order={3}>{student.firstName} {student.middleName ? `${student.middleName} ` : ''}{student.lastName}</Title>
            {student.nameNepali && <Text size="sm" c="dimmed">{student.nameNepali}</Text>}
            <Text size="sm" c="dimmed">{className} · Roll {student.rollNumber ?? 'Not recorded'}</Text>
          </div>
          <Badge variant="light" tt="capitalize">{student.status}</Badge>
        </Group>
        </Card>

        <SimpleGrid cols={{ base: 1, sm: 3 }} mb="lg">
          <Card withBorder padding="sm" radius="md"><Text size="xs" c="dimmed">TOTAL FEES</Text><Text fw={700}>NPR {student.feeSummary.total}</Text></Card>
          <Card withBorder padding="sm" radius="md"><Text size="xs" c="dimmed">PAID</Text><Text fw={700} c="teal">NPR {student.feeSummary.paid}</Text></Card>
          <Card withBorder padding="sm" radius="md"><Text size="xs" c="dimmed">DUE</Text><Text fw={700} c={student.feeSummary.due > 0 ? 'red' : 'teal'}>NPR {student.feeSummary.due}</Text></Card>
        </SimpleGrid>

        <Tabs defaultValue="personal">
          <Tabs.List>
            <Tabs.Tab value="personal">Personal</Tabs.Tab>
            <Tabs.Tab value="family">Family ({student.parentLinks.length})</Tabs.Tab>
            <Tabs.Tab value="enrollment">Enrollment ({student.enrollments.length})</Tabs.Tab>
            <Tabs.Tab value="fees">Billing</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="personal" pt="md">
            <Table striped><Table.Tbody>
              <Table.Tr><Table.Th>Gender</Table.Th><Table.Td tt="capitalize">{student.gender || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Date of birth</Table.Th><Table.Td>{formatDualCalendarDate(student.dateOfBirth)}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Admission date</Table.Th><Table.Td>{student.admissionDate ? new Date(student.admissionDate).toLocaleDateString() : 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Address</Table.Th><Table.Td>{student.address || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Permanent address</Table.Th><Table.Td>{student.permanentAddress || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Temporary address</Table.Th><Table.Td>{student.temporaryAddress || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Lives with</Table.Th><Table.Td>{student.livesWith || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Blood group</Table.Th><Table.Td>{student.bloodGroup || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Hobbies / interests</Table.Th><Table.Td>{student.hobbies || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Physical health</Table.Th><Table.Td>{student.physicalConditions || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Mental health</Table.Th><Table.Td>{student.mentalHealthConditions || 'Not recorded'}</Table.Td></Table.Tr>
              <Table.Tr><Table.Th>Guardian on record</Table.Th><Table.Td>{student.guardianName || 'Not recorded'}{student.guardianNameNepali ? ` · ${student.guardianNameNepali}` : ''}{student.guardianPhone ? ` · ${student.guardianPhone}` : ''}{student.guardianEmail ? ` · ${student.guardianEmail}` : ''}</Table.Td></Table.Tr>
            </Table.Tbody></Table>
          </Tabs.Panel>
          <Tabs.Panel value="family" pt="md">
            {student.parentLinks.length ? <Stack gap="sm">{student.parentLinks.map((link) => (
              <Card key={link._id} withBorder padding="md" radius="md">
                <Group wrap="nowrap">
                  <Avatar src={link.parentUserId.profileImage} color="indigo" radius="xl">{(link.parentUserId.displayName || link.parentUserId.username || 'P').slice(0, 1)}</Avatar>
                  <div style={{ minWidth: 0 }}>
                    <Text fw={700}>{link.parentUserId.displayName || link.parentUserId.username || 'Parent / guardian'}</Text>
                    {link.parentUserId.displayNameNepali && <Text size="sm" c="dimmed">{link.parentUserId.displayNameNepali}</Text>}
                    <Group gap="xs"><Badge variant="light" tt="capitalize">{link.relationship.replaceAll('_', ' ')}</Badge>{link.isPrimaryContact && <Badge color="teal" variant="light">Primary contact</Badge>}</Group>
                    <Text size="sm" mt={4}>{link.parentUserId.phoneNumber || 'Phone not recorded'} · {link.parentUserId.email || 'Email not recorded'}</Text>
                    {(link.parentUserId.occupation || link.parentUserId.employerName) && <Text size="xs" c="dimmed">{[link.parentUserId.occupation, link.parentUserId.employerName].filter(Boolean).join(' · ')}</Text>}
                  </div>
                </Group>
              </Card>
            ))}</Stack> : <Text c="dimmed">No linked family profiles yet.</Text>}
          </Tabs.Panel>
          <Tabs.Panel value="enrollment" pt="md">
            <Table.ScrollContainer minWidth={620}><Table striped><Table.Thead><Table.Tr><Table.Th>Year</Table.Th><Table.Th>Class</Table.Th><Table.Th>Type</Table.Th><Table.Th>Status</Table.Th><Table.Th>Start</Table.Th></Table.Tr></Table.Thead><Table.Tbody>
              {student.enrollments.map((entry) => <Table.Tr key={entry._id}><Table.Td>{entry.academicYearId?.name || '—'}</Table.Td><Table.Td>{entry.classId?.className} {entry.classId?.section}</Table.Td><Table.Td tt="capitalize">{entry.enrollmentType}</Table.Td><Table.Td tt="capitalize">{entry.status}</Table.Td><Table.Td>{new Date(entry.enrollmentDate).toLocaleDateString()}</Table.Td></Table.Tr>)}
              {!student.enrollments.length && <Table.Tr><Table.Td colSpan={5}><Text c="dimmed">No enrollment history.</Text></Table.Td></Table.Tr>}
            </Table.Tbody></Table></Table.ScrollContainer>
          </Tabs.Panel>
          <Tabs.Panel value="fees" pt="md">
            <Divider label="Charges" mb="sm" />
            <Table.ScrollContainer minWidth={580}><Table striped><Table.Thead><Table.Tr><Table.Th>Year</Table.Th><Table.Th>Charge</Table.Th><Table.Th>Month</Table.Th><Table.Th>Amount</Table.Th><Table.Th>Paid</Table.Th><Table.Th>Status</Table.Th></Table.Tr></Table.Thead><Table.Tbody>
              {student.feeCharges.map((fee) => <Table.Tr key={fee._id}><Table.Td>{fee.academicYearId?.name || '—'}</Table.Td><Table.Td tt="capitalize">{fee.category.replaceAll('_', ' ')}</Table.Td><Table.Td>{fee.month || '—'}</Table.Td><Table.Td>NPR {fee.amount}</Table.Td><Table.Td>NPR {fee.paidAmount}</Table.Td><Table.Td tt="capitalize">{fee.status}</Table.Td></Table.Tr>)}
              {!student.feeCharges.length && <Table.Tr><Table.Td colSpan={6}><Text c="dimmed">No charges recorded.</Text></Table.Td></Table.Tr>}
            </Table.Tbody></Table></Table.ScrollContainer>
            <Divider label="Payment receipts" mt="lg" mb="sm" />
            <Table.ScrollContainer minWidth={480}><Table striped><Table.Thead><Table.Tr><Table.Th>Date</Table.Th><Table.Th>Amount</Table.Th><Table.Th>Method</Table.Th><Table.Th>Receipt</Table.Th></Table.Tr></Table.Thead><Table.Tbody>
              {student.feePayments.map((payment) => <Table.Tr key={payment._id}><Table.Td>{new Date(payment.paidAt).toLocaleDateString()}</Table.Td><Table.Td>NPR {payment.amount}</Table.Td><Table.Td>{payment.paymentMethod || '—'}</Table.Td><Table.Td>{payment.receiptNumber || '—'}</Table.Td></Table.Tr>)}
              {!student.feePayments.length && <Table.Tr><Table.Td colSpan={4}><Text c="dimmed">No payments recorded.</Text></Table.Td></Table.Tr>}
            </Table.Tbody></Table></Table.ScrollContainer>
          </Tabs.Panel>
        </Tabs>
      </Stack>}
    </Modal>
  );
}
