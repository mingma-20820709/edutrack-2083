import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Group, Modal, NumberInput, Pagination, Select, Table, Text, TextInput, Textarea, Title } from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import type { PaginatedResponse, SchoolClass, Student } from '../types';
import { NepaliDatePicker } from '../components/NepaliDatePicker';
import { formatNepaliDate, toLocalDateInputValue } from '../lib/calendarDates';

interface AcademicYear {
  _id: string;
  name: string;
  isCurrent: boolean;
  status: string;
}

interface Enrollment {
  _id: string;
  studentId: { _id: string; admissionNumber: string; firstName: string; lastName: string };
  classId: { _id: string; className: string; section: string };
  previousClassId?: { _id: string; className: string; section: string };
  academicYearId: { _id: string; name: string };
  enrollmentType: string;
  status: 'active' | 'completed' | 'transferred' | 'withdrawn';
  statusHistory: Array<{ status: string; changedAt: string; remarks?: string }>;
  enrollmentDate: string;
  completionDate?: string;
  remarks?: string;
}

interface EnrollmentForm {
  studentId: string;
  academicYearId: string;
  classId: string;
  rollNumber: number;
  enrollmentType: string;
  enrollmentDate: string;
  remarks: string;
  admissionFeeAmount: number;
  monthlyFeeAmount: number;
  monthlyFeeMonth: string;
  pencilAmount: number;
  beltAmount: number;
  dressAmount: number;
  bookAmount: number;
  transportAmount: number;
  otherFeeAmount: number;
  initialPaymentAmount: number;
  paymentMethod: string;
  receiptNumber: string;
}

const emptyForm: EnrollmentForm = {
  studentId: '',
  academicYearId: '',
  classId: '',
  rollNumber: 0,
  enrollmentType: 'new',
  enrollmentDate: toLocalDateInputValue(new Date()),
  remarks: '',
  admissionFeeAmount: 0,
  monthlyFeeAmount: 0,
  monthlyFeeMonth: '',
  pencilAmount: 0,
  beltAmount: 0,
  dressAmount: 0,
  bookAmount: 0,
  transportAmount: 0,
  otherFeeAmount: 0,
  initialPaymentAmount: 0,
  paymentMethod: 'cash',
  receiptNumber: '',
};

function errorText(error: unknown) {
  const response = error as { response?: { data?: { message?: string | string[] } } };
  const message = response.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : message || 'Unknown error';
}

export function EnrollmentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [history, setHistory] = useState<Enrollment[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [yearFilter, setYearFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [form, setForm] = useState<EnrollmentForm>(emptyForm);
  const [modalOpen, setModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });

  useEffect(() => {
    void Promise.all([
      api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 100 } }),
      api.get<PaginatedResponse<AcademicYear>>('/academic-years', { params: { page: 1, limit: 100 } }),
      api.get<PaginatedResponse<SchoolClass>>('/classes', { params: { page: 1, limit: 100, isActive: true } }),
    ]).then(([studentResponse, yearResponse, classResponse]) => {
      setStudents(studentResponse.data.data);
      setYears(yearResponse.data.data);
      setClasses(classResponse.data.data);
      const current = yearResponse.data.data.find((year) => year.isCurrent);
      if (current) {
        setYearFilter(current._id);
        setForm((value) => ({ ...value, academicYearId: current._id }));
      }
    }).catch((error: unknown) => {
      notifications.show({ title: 'Could not load enrollment options', message: errorText(error), color: 'red' });
    });
  }, []);

  const load = useCallback(async (page = 1) => {
    try {
      const { data } = await api.get<Enrollment[]>('/enrollments', {
        params: {
          academicYearId: yearFilter || undefined,
          status: statusFilter || undefined,
        },
      });
      setEnrollments(data);
      setPagination({ total: data.length, page, totalPages: Math.max(1, Math.ceil(data.length / 10)) });
    } catch (error: unknown) {
      notifications.show({ title: 'Could not load enrollments', message: errorText(error), color: 'red' });
    }
  }, [yearFilter, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(1), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const saveEnrollment = async () => {
    setSaving(true);
    try {
      const currentClassId = students.find((student) => student._id === form.studentId)?.currentClassId;
      await api.post('/enrollments', {
        ...form,
        rollNumber: form.rollNumber || undefined,
        monthlyFeeMonth: form.monthlyFeeMonth || undefined,
        extraFees: [
          { category: 'pencil', amount: form.pencilAmount, description: 'Pencil and stationery charge' },
          { category: 'belt', amount: form.beltAmount, description: 'School belt charge' },
          { category: 'dress', amount: form.dressAmount, description: 'Uniform / dress charge' },
          { category: 'book', amount: form.bookAmount, description: 'Book charge' },
          { category: 'transport', amount: form.transportAmount, description: 'Transport charge' },
          { category: 'other', amount: form.otherFeeAmount, description: 'Other enrollment charge' },
        ].filter((fee) => fee.amount > 0),
        previousClassId: typeof currentClassId === 'string'
          ? currentClassId
          : currentClassId?._id,
      });
      notifications.show({ title: 'Enrollment created', message: 'Student was enrolled and their current class updated.', color: 'green' });
      setModalOpen(false);
      setForm({ ...emptyForm, academicYearId: yearFilter || '' });
      await load();
    } catch (error: unknown) {
      notifications.show({ title: 'Could not enroll student', message: errorText(error), color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (enrollment: Enrollment, status: Enrollment['status']) => {
    try {
      await api.patch(`/enrollments/${enrollment._id}/status`, { status });
      notifications.show({ title: 'Enrollment updated', message: `Enrollment marked ${status}.`, color: 'green' });
      await load(pagination.page);
    } catch (error: unknown) {
      notifications.show({ title: 'Could not update enrollment', message: errorText(error), color: 'red' });
    }
  };

  const openHistory = async (studentId: string) => {
    try {
      const { data } = await api.get<Enrollment[]>(`/enrollments/student/${studentId}/history`);
      setHistory(data);
      setSelectedStudent(studentId);
      setHistoryOpen(true);
    } catch (error: unknown) {
      notifications.show({ title: 'Could not load student history', message: errorText(error), color: 'red' });
    }
  };

  const visibleEnrollments = enrollments.slice((pagination.page - 1) * 10, pagination.page * 10);
  const availableClasses = classes.filter((schoolClass) =>
    years.find((year) => year._id === form.academicYearId)?.name === schoolClass.academicYear,
  );
  const enrollmentTotal = form.admissionFeeAmount + form.monthlyFeeAmount + form.pencilAmount + form.beltAmount
    + form.dressAmount + form.bookAmount + form.transportAmount + form.otherFeeAmount;
  const canSave = Boolean(form.studentId && form.academicYearId && form.classId && form.enrollmentDate)
    && form.initialPaymentAmount <= enrollmentTotal
    && (!form.monthlyFeeAmount || form.monthlyFeeMonth);

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Academic records</Text><Title order={2}>Enrollments</Title></div>
        <Button leftSection={<IconPlus size={18} />} onClick={() => { setForm({ ...emptyForm, academicYearId: yearFilter || '' }); setModalOpen(true); }}>Enroll student</Button>
      </div>
      <div className="table-toolbar">
        <Select label="Academic year" clearable value={yearFilter} onChange={setYearFilter}
          data={years.map((year) => ({ value: year._id, label: year.name }))} />
        <Select label="Enrollment status" clearable value={statusFilter} onChange={setStatusFilter}
          data={[{ value: 'active', label: 'Active' }, { value: 'completed', label: 'Completed' }, { value: 'transferred', label: 'Transferred' }, { value: 'withdrawn', label: 'Withdrawn' }]} />
      </div>
      <div className="table-card">
        <Table.ScrollContainer minWidth={1000}>
          <Table verticalSpacing="md" highlightOnHover>
            <Table.Thead><Table.Tr><Table.Th>Student</Table.Th><Table.Th>Year</Table.Th><Table.Th>Class</Table.Th><Table.Th>Enrollment type</Table.Th><Table.Th>Date</Table.Th><Table.Th>Status</Table.Th><Table.Th>Actions</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {visibleEnrollments.map((entry) => (
                <Table.Tr key={entry._id}>
                  <Table.Td>
                    <Button variant="subtle" size="compact-sm" px={0} onClick={() => void openHistory(entry.studentId._id)}>
                      {entry.studentId.firstName} {entry.studentId.lastName}
                    </Button>
                    <Text size="xs" c="dimmed">{entry.studentId.admissionNumber}</Text>
                  </Table.Td>
                  <Table.Td>{entry.academicYearId.name}</Table.Td>
                  <Table.Td>{entry.classId.className} - {entry.classId.section}</Table.Td>
                  <Table.Td tt="capitalize">{entry.enrollmentType}</Table.Td>
                  <Table.Td>{formatNepaliDate(entry.enrollmentDate)}</Table.Td>
                  <Table.Td><Badge tt="capitalize" color={entry.status === 'active' ? 'teal' : entry.status === 'transferred' ? 'orange' : 'gray'}>{entry.status}</Badge></Table.Td>
                  <Table.Td>
                    {entry.status === 'active' && (
                      <Group gap="xs">
                        <Button size="xs" variant="light" onClick={() => void changeStatus(entry, 'completed')}>Complete</Button>
                        <Button size="xs" variant="light" color="orange" onClick={() => void changeStatus(entry, 'transferred')}>Transfer</Button>
                        <Button size="xs" variant="light" color="red" onClick={() => void changeStatus(entry, 'withdrawn')}>Withdraw</Button>
                      </Group>
                    )}
                  </Table.Td>
                </Table.Tr>
              ))}
              {visibleEnrollments.length === 0 && <Table.Tr><Table.Td colSpan={7}><Text ta="center" c="dimmed" py="xl">No enrollments for this filter.</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="space-between" p="md">
          <Text size="sm" c="dimmed">{pagination.total} enrollments</Text>
          <Pagination value={pagination.page} total={pagination.totalPages} onChange={(page) => setPagination((state) => ({ ...state, page }))} />
        </Group>
      </div>
      <Modal opened={modalOpen} onClose={() => setModalOpen(false)} title="Enroll student" centered>
        <Select label="Student" searchable required value={form.studentId} onChange={(value) => setForm({ ...form, studentId: value || '' })}
          data={students.map((student) => ({ value: student._id, label: `${student.admissionNumber} - ${student.firstName} ${student.lastName}` }))} />
        <Select label="Academic year" searchable required mt="md" value={form.academicYearId} onChange={(value) => setForm({ ...form, academicYearId: value || '', classId: '' })}
          data={years.filter((year) => year.status !== 'completed').map((year) => ({ value: year._id, label: year.name }))} />
        <Select label="Class and section" searchable required mt="md" value={form.classId} onChange={(value) => setForm({ ...form, classId: value || '' })}
          data={availableClasses.map((schoolClass) => ({ value: schoolClass._id, label: `${schoolClass.className} - ${schoolClass.section}` }))} />
        <NumberInput label="Roll number in this class" min={1} mt="md" value={form.rollNumber || ''} onChange={(value) => setForm({ ...form, rollNumber: Number(value) || 0 })} />
        <Select label="Enrollment type" mt="md" value={form.enrollmentType} onChange={(value) => setForm({ ...form, enrollmentType: value || 'new' })}
          data={[{ value: 'new', label: 'New admission' }, { value: 'continuing', label: 'Continuing' }, { value: 'transfer', label: 'Transfer in' }, { value: 'promotion', label: 'Promoted / upgraded' }, { value: 'repetition', label: 'Repeating / failed' }, { value: 'downgrade', label: 'Downgraded' }]} />
        <NepaliDatePicker label="भर्ना मिति" required value={form.enrollmentDate ? new Date(`${form.enrollmentDate}T12:00:00`) : null} onChange={(date) => setForm({ ...form, enrollmentDate: date ? toLocalDateInputValue(date) : '' })} />
        <Textarea label="Remarks" mt="md" maxLength={500} value={form.remarks} onChange={(event) => setForm({ ...form, remarks: event.currentTarget.value })} />
        <Title order={5} mt="lg">Enrollment and initial billing</Title>
        <div className="form-grid" style={{ marginTop: 12 }}>
          <NumberInput label="Admission fee (NPR)" min={0} value={form.admissionFeeAmount} onChange={(value) => setForm({ ...form, admissionFeeAmount: Number(value) })} />
          <NumberInput label="Monthly fee (NPR)" min={0} value={form.monthlyFeeAmount} onChange={(value) => setForm({ ...form, monthlyFeeAmount: Number(value) })} />
          <TextInput label="Monthly fee month" placeholder="YYYY-MM" value={form.monthlyFeeMonth} onChange={(event) => setForm({ ...form, monthlyFeeMonth: event.currentTarget.value })} />
          <NumberInput label="Pencil / stationery (NPR)" min={0} value={form.pencilAmount} onChange={(value) => setForm({ ...form, pencilAmount: Number(value) })} />
          <NumberInput label="Belt (NPR)" min={0} value={form.beltAmount} onChange={(value) => setForm({ ...form, beltAmount: Number(value) })} />
          <NumberInput label="Dress / uniform (NPR)" min={0} value={form.dressAmount} onChange={(value) => setForm({ ...form, dressAmount: Number(value) })} />
          <NumberInput label="Books (NPR)" min={0} value={form.bookAmount} onChange={(value) => setForm({ ...form, bookAmount: Number(value) })} />
          <NumberInput label="Transport (NPR)" min={0} value={form.transportAmount} onChange={(value) => setForm({ ...form, transportAmount: Number(value) })} />
          <NumberInput label="Other extra fee (NPR)" min={0} value={form.otherFeeAmount} onChange={(value) => setForm({ ...form, otherFeeAmount: Number(value) })} />
          <NumberInput label="Initial payment (NPR)" min={0} value={form.initialPaymentAmount} onChange={(value) => setForm({ ...form, initialPaymentAmount: Number(value) })} />
          <Select label="Payment method" value={form.paymentMethod} onChange={(value) => setForm({ ...form, paymentMethod: value || 'cash' })} data={[{value:'cash',label:'Cash'},{value:'bank',label:'Bank'},{value:'esewa',label:'eSewa'},{value:'khalti',label:'Khalti'}]} />
          <TextInput label="Receipt number" value={form.receiptNumber} onChange={(event) => setForm({ ...form, receiptNumber: event.currentTarget.value })} />
        </div>
        <Group justify="flex-end" mt="xl"><Button variant="default" onClick={() => setModalOpen(false)}>Cancel</Button><Button loading={saving} disabled={!canSave} onClick={() => void saveEnrollment()}>Enroll</Button></Group>
      </Modal>
      <Modal opened={historyOpen} onClose={() => setHistoryOpen(false)} title="Student enrollment history" centered size="lg">
        <Table>
          <Table.Thead><Table.Tr><Table.Th>Academic year</Table.Th><Table.Th>Class</Table.Th><Table.Th>Type</Table.Th><Table.Th>Status</Table.Th><Table.Th>Date</Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>
            {history.map((entry) => (
              <Table.Tr key={entry._id}>
                <Table.Td>{entry.academicYearId.name}</Table.Td>
                <Table.Td>{entry.classId.className} - {entry.classId.section}</Table.Td>
                <Table.Td tt="capitalize">{entry.enrollmentType}</Table.Td>
                <Table.Td tt="capitalize">{entry.status}</Table.Td>
                <Table.Td>{new Date(entry.enrollmentDate).toLocaleDateString()}</Table.Td>
              </Table.Tr>
            ))}
            {history.length === 0 && <Table.Tr><Table.Td colSpan={5}><Text ta="center" c="dimmed">No history found</Text></Table.Td></Table.Tr>}
          </Table.Tbody>
        </Table>
        {history.map((entry) => (
          <div key={`${entry._id}-changes`}>
            {entry.statusHistory?.length > 1 && (
              <Text size="xs" c="dimmed" mt="xs">
                {entry.statusHistory.slice(1).map((change) => `${change.status} · ${formatNepaliDate(change.changedAt)}${change.remarks ? ` · ${change.remarks}` : ''}`).join(' | ')}
              </Text>
            )}
          </div>
        ))}
        <Text size="xs" c="dimmed" mt="md">Student record: {selectedStudent}</Text>
      </Modal>
    </div>
  );
}
