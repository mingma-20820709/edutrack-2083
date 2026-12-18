import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge, Button, Group, Modal, NumberInput, Select, Table, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { formatNepaliDateTime } from '../lib/calendarDates';
import type { FeeCharge, FeePayment, PaginatedResponse, Student } from '../types';

interface FeeData {
  summary: { total: number; paid: number; due: number };
  charges: FeeCharge[];
  payments: FeePayment[];
}

export function FeesPage() {
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<Student[]>([]);
  const [studentId, setStudentId] = useState<string | null>(searchParams.get('studentId'));
  const [academicYears, setAcademicYears] = useState<Array<{ _id: string; name: string }>>([]);
  const [academicYearId, setAcademicYearId] = useState<string | null>(null);
  const [feeData, setFeeData] = useState<FeeData | null>(null);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [selectedFee, setSelectedFee] = useState<FeeCharge | null>(null);
  const [charge, setCharge] = useState({ category: 'monthly_fee', month: '', amount: 0, description: '' });
  const [payment, setPayment] = useState({ amount: 0, paymentMethod: 'cash', receiptNumber: '', remarks: '' });

  useEffect(() => {
    void Promise.all([
      api.get<PaginatedResponse<Student>>('/students', { params: { limit: 100 } }),
      api.get<PaginatedResponse<{ _id: string; name: string; isCurrent?: boolean }>>('/academic-years', { params: { page: 1, limit: 100 } }),
    ]).then(([studentResponse, yearResponse]) => {
      setStudents(studentResponse.data.data);
      const years = yearResponse.data.data || [];
      setAcademicYears(years);
      if (years.length > 0) setAcademicYearId(years.find((year: { isCurrent?: boolean }) => year.isCurrent)?._id || years[0]._id);
    }).catch(() => notifications.show({ title: 'Could not load fee data', message: 'Check the API connection.', color: 'red' }));
  }, []);

  useEffect(() => {
    if (!studentId) return;
    void api.get<FeeData>(`/fees/student/${studentId}`, {
      params: { academicYearId: academicYearId || undefined },
    })
      .then(({ data }) => setFeeData(data))
      .catch((error: unknown) => {
        setFeeData(null);
        const response = error as { response?: { data?: { message?: string } } };
        notifications.show({ title: 'Could not load student fees', message: response.response?.data?.message || 'Unknown error', color: 'red' });
      });
  }, [studentId, academicYearId]);

  const reloadFees = async () => {
    if (!studentId) return;
    const { data } = await api.get<FeeData>(`/fees/student/${studentId}`, {
      params: { academicYearId: academicYearId || undefined },
    });
    setFeeData(data);
  };

  const createCharge = async () => {
    if (!studentId || !academicYearId || charge.amount <= 0) return;
    try {
      await api.post('/fees/charges', {
        studentId,
        academicYearId,
        category: charge.category,
        month: charge.category === 'monthly_fee' ? charge.month : undefined,
        amount: charge.amount,
        description: charge.description,
      });
      setChargeOpen(false);
      setCharge({ category: 'monthly_fee', month: '', amount: 0, description: '' });
      await reloadFees();
      notifications.show({ title: 'Fee added', message: 'The charge was recorded.', color: 'green' });
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not add fee', message: response.response?.data?.message || 'Unknown error', color: 'red' });
    }
  };

  const recordPayment = async () => {
    if (!selectedFee || payment.amount <= 0) return;
    try {
      await api.patch(`/fees/charges/${selectedFee._id}/pay`, payment);
      setPaymentOpen(false);
      setPayment({ amount: 0, paymentMethod: 'cash', receiptNumber: '', remarks: '' });
      await reloadFees();
      notifications.show({ title: 'Payment recorded', message: 'Receipt and balance were updated.', color: 'green' });
    } catch (err: unknown) {
      const response = err as { response?: { data?: { message?: string } } };
      notifications.show({ title: 'Could not record payment', message: response.response?.data?.message || 'Unknown error', color: 'red' });
    }
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div><Text c="dimmed" size="sm">Accounts</Text><Title order={2}>Student fees</Title></div>
        <Button disabled={!studentId || !academicYearId} onClick={() => setChargeOpen(true)}>Add charge</Button>
      </div>
      <Group mb="md">
        <Select searchable label="Student" placeholder="Select student" value={studentId} onChange={(value) => { setFeeData(null); setStudentId(value); }}
          data={students.map((student) => ({ value: student._id, label: `${student.admissionNumber} - ${student.firstName} ${student.lastName}` }))}
          style={{ width: 320 }} />
        <Select label="Academic year" placeholder="All years" clearable value={academicYearId} onChange={(value) => { setFeeData(null); setAcademicYearId(value); }}
          data={academicYears.map((year) => ({ value: year._id, label: year.name }))} />
      </Group>
      {feeData && (
        <Group mb="md">
          <Badge size="lg" variant="light" color="blue">Total NPR {feeData.summary.total}</Badge>
          <Badge size="lg" variant="light" color="teal">Paid NPR {feeData.summary.paid}</Badge>
          <Badge size="lg" variant="light" color="red">Due NPR {feeData.summary.due}</Badge>
        </Group>
      )}
      <div className="table-card">
        <Table.ScrollContainer minWidth={850}>
          <Table verticalSpacing="md">
            <Table.Thead><Table.Tr><Table.Th>Charge</Table.Th><Table.Th>Month</Table.Th><Table.Th>Total</Table.Th><Table.Th>Paid</Table.Th><Table.Th>Remaining</Table.Th><Table.Th>Status</Table.Th><Table.Th /></Table.Tr></Table.Thead>
            <Table.Tbody>
              {feeData?.charges.map((fee) => (
                <Table.Tr key={fee._id}>
                  <Table.Td><Text fw={600} tt="capitalize">{fee.category.replaceAll('_', ' ')}</Text><Text size="xs" c="dimmed">{fee.description}</Text></Table.Td>
                  <Table.Td>{fee.month || '—'}</Table.Td>
                  <Table.Td>NPR {fee.amount}</Table.Td>
                  <Table.Td>NPR {fee.paidAmount}</Table.Td>
                  <Table.Td>NPR {fee.amount - fee.paidAmount}</Table.Td>
                  <Table.Td><Badge color={fee.status === 'paid' ? 'teal' : fee.status === 'partial' ? 'yellow' : 'red'} tt="capitalize">{fee.status}</Badge></Table.Td>
                  <Table.Td>{fee.status !== 'paid' && <Button size="xs" variant="light" onClick={() => { setSelectedFee(fee); setPayment({ ...payment, amount: fee.amount - fee.paidAmount }); setPaymentOpen(true); }}>Record payment</Button>}</Table.Td>
                </Table.Tr>
              ))}
              {(!feeData || feeData.charges.length === 0) && <Table.Tr><Table.Td colSpan={7}><Text ta="center" c="dimmed" py="xl">{studentId ? 'No fee charges found' : 'Select a student'}</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </div>
      <Title order={4} mt="xl" mb="sm">Payment history</Title>
      <div className="table-card">
        <Table.ScrollContainer minWidth={750}>
          <Table verticalSpacing="sm">
            <Table.Thead><Table.Tr><Table.Th>Paid at</Table.Th><Table.Th>Amount</Table.Th><Table.Th>Method</Table.Th><Table.Th>Receipt</Table.Th><Table.Th>Received by</Table.Th><Table.Th>Remarks</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              {feeData?.payments.map((item) => (
                <Table.Tr key={item._id}>
                  <Table.Td>{formatNepaliDateTime(item.paidAt)}</Table.Td>
                  <Table.Td>NPR {item.amount}</Table.Td>
                  <Table.Td>{item.paymentMethod || '—'}</Table.Td>
                  <Table.Td>{item.receiptNumber || '—'}</Table.Td>
                  <Table.Td>{typeof item.receivedBy === 'object' ? item.receivedBy.displayName || item.receivedBy.username || '—' : '—'}</Table.Td>
                  <Table.Td>{item.remarks || '—'}</Table.Td>
                </Table.Tr>
              ))}
              {(!feeData || feeData.payments.length === 0) && <Table.Tr><Table.Td colSpan={6}><Text ta="center" c="dimmed" py="md">No payments recorded for this student and year.</Text></Table.Td></Table.Tr>}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </div>
      <Modal opened={chargeOpen} onClose={() => setChargeOpen(false)} title="Add fee charge" centered>
        <Select label="Charge type" value={charge.category} onChange={(value) => setCharge({ ...charge, category: value || 'monthly_fee' })}
          data={[{ value:'monthly_fee',label:'Monthly fee'},{value:'admission_fee',label:'Admission fee'},{value:'pencil',label:'Pencil'},{value:'belt',label:'Belt'},{value:'dress',label:'Dress'},{value:'book',label:'Book'},{value:'transport',label:'Transport'},{value:'other',label:'Other'}]} />
        {charge.category === 'monthly_fee' && <TextInput label="Month" placeholder="2026-01" value={charge.month} onChange={(event) => setCharge({ ...charge, month: event.currentTarget.value })} mt="md" />}
        <NumberInput label="Amount (NPR)" min={1} value={charge.amount} onChange={(value) => setCharge({ ...charge, amount: Number(value) })} mt="md" />
        <TextInput label="Description" value={charge.description} onChange={(event) => setCharge({ ...charge, description: event.currentTarget.value })} mt="md" />
        <Group justify="flex-end" mt="xl"><Button variant="default" onClick={() => setChargeOpen(false)}>Cancel</Button><Button onClick={() => void createCharge()} disabled={charge.amount <= 0 || (charge.category === 'monthly_fee' && !charge.month)}>Add charge</Button></Group>
      </Modal>
      <Modal opened={paymentOpen} onClose={() => setPaymentOpen(false)} title="Record payment" centered>
        <NumberInput label="Amount (NPR)" min={1} value={payment.amount} onChange={(value) => setPayment({ ...payment, amount: Number(value) })} />
        <Select label="Payment method" value={payment.paymentMethod} onChange={(value) => setPayment({ ...payment, paymentMethod: value || 'cash' })} mt="md" data={[{value:'cash',label:'Cash'},{value:'bank',label:'Bank'},{value:'esewa',label:'eSewa'},{value:'khalti',label:'Khalti'}]} />
        <TextInput label="Receipt number" value={payment.receiptNumber} onChange={(event) => setPayment({ ...payment, receiptNumber: event.currentTarget.value })} mt="md" />
        <TextInput label="Remarks" value={payment.remarks} onChange={(event) => setPayment({ ...payment, remarks: event.currentTarget.value })} mt="md" />
        <Group justify="flex-end" mt="xl"><Button variant="default" onClick={() => setPaymentOpen(false)}>Cancel</Button><Button onClick={() => void recordPayment()} disabled={payment.amount <= 0}>Record payment</Button></Group>
      </Modal>
    </div>
  );
}
