import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Group, Pagination, Select, Table, Text, Title } from '@mantine/core';
import { IconDownload, IconShieldLock } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';

interface FamilyContact {
  relationship: string;
  displayName?: string;
  username?: string;
  email?: string;
  phoneNumber?: string;
  occupation?: string;
  employerName?: string;
  workplaceAddress?: string;
  permanentAddress?: string;
  temporaryAddress?: string;
  spouseName?: string;
  spousePhoneNumber?: string;
  spouseOccupation?: string;
  spouseEmployerName?: string;
  spouseWorkplaceAddress?: string;
}

interface RosterRow {
  student: {
    _id: string;
    admissionNumber: string;
    firstName: string;
    middleName?: string;
    lastName: string;
    bloodGroup?: string;
    hobbies?: string;
    physicalConditions?: string;
    mentalHealthConditions?: string;
    address?: string;
    permanentAddress?: string;
    temporaryAddress?: string;
  };
  academicYear: string;
  academicYears?: string[];
  className: string;
  section: string;
  enrollmentType: string;
  parents: FamilyContact[];
}

interface RosterResponse {
  academicYears: Array<{ _id: string; name: string }>;
  rowLimitPerGradeSection: number;
  data: RosterRow[];
}

const notRecorded = 'Not recorded';

function contactDescription(contact: FamilyContact) {
  const name = contact.displayName || contact.username || 'Unnamed contact';
  return [
    `${name} (${contact.relationship.replaceAll('_', ' ')})`,
    contact.phoneNumber,
    contact.occupation,
    contact.employerName,
    contact.workplaceAddress,
    contact.permanentAddress ? `Permanent: ${contact.permanentAddress}` : '',
    contact.temporaryAddress ? `Temporary: ${contact.temporaryAddress}` : '',
  ].filter(Boolean).join(' · ');
}

function familyColumns(contacts: FamilyContact[]) {
  const mother: string[] = [];
  const father: string[] = [];
  const other: string[] = [];

  for (const contact of contacts) {
    const description = contactDescription(contact);
    if (contact.relationship === 'mother' || contact.relationship === 'step_mother') {
      mother.push(description);
    } else if (contact.relationship === 'father' || contact.relationship === 'step_father') {
      father.push(description);
    } else {
      other.push(description);
    }

    if (contact.spouseName) {
      other.push([
        `Spouse/relative: ${contact.spouseName}`,
        contact.spousePhoneNumber,
        contact.spouseOccupation,
        contact.spouseEmployerName,
        contact.spouseWorkplaceAddress,
      ].filter(Boolean).join(' · '));
    }
  }

  return {
    mother: mother.join(' | ') || notRecorded,
    father: father.join(' | ') || notRecorded,
    other: other.join(' | ') || notRecorded,
  };
}

function csvCell(value: unknown) {
  const rawText = String(value ?? '');
  const text = /^[\t\r ]*[=+\-@]/.test(rawText) ? `'${rawText}` : rawText;
  return `"${text.replaceAll('"', '""')}"`;
}

function downloadCsv(filename: string, rows: Array<Array<unknown>>) {
  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function exportRows(rows: RosterRow[]) {
  const header = [
    'Academic year', 'Class', 'Section', 'Admission number', 'Student name',
    'Blood group', 'Hobbies', 'Physical health notes', 'Mental health / support notes',
    'Current address', 'Permanent address', 'Temporary address',
    'Mother / stepmother', 'Father / stepfather', 'Other relative / guardian / neighbor',
  ];
  const data = rows.map((row) => {
    const family = familyColumns(row.parents);
    return [
      (row.academicYears || [row.academicYear]).join(' | '),
      row.className,
      row.section,
      row.student.admissionNumber,
      [row.student.firstName, row.student.middleName, row.student.lastName].filter(Boolean).join(' '),
      row.student.bloodGroup || notRecorded,
      row.student.hobbies || notRecorded,
      row.student.physicalConditions || notRecorded,
      row.student.mentalHealthConditions || notRecorded,
      row.student.address || notRecorded,
      row.student.permanentAddress || notRecorded,
      row.student.temporaryAddress || notRecorded,
      family.mother,
      family.father,
      family.other,
    ];
  });
  downloadCsv('student-roster-confidential.csv', [header, ...data]);
}

function downloadFictionalSample() {
  const years = ['DEMO YEAR 1 (FICTIONAL)', 'DEMO YEAR 2 (FICTIONAL)'];
  const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const hobbies = ['Reading', 'Drawing', 'Football', 'Music', 'Gardening'];
  const headers = [
    'Academic year', 'Class', 'Section', 'Admission number', 'Student name',
    'Blood group', 'Hobbies', 'Physical health notes', 'Mental health / support notes',
    'Current address', 'Permanent address', 'Temporary address',
    'Mother / stepmother', 'Father / stepfather', 'Other relative / guardian / neighbor',
  ];
  const rows: Array<Array<unknown>> = [headers];
  let number = 1;

  for (const year of years) {
    for (const grade of [3, 4, 5]) {
      for (const section of ['A', 'B']) {
        for (let index = 0; index < 15; index += 1) {
          const id = String(number).padStart(3, '0');
          rows.push([
            year,
            `Class ${grade}`,
            section,
            `DEMO-${id}`,
            `Sample Student ${id}`,
            groups[(number - 1) % groups.length],
            hobbies[(number - 1) % hobbies.length],
            number % 11 === 0 ? 'Fictional example: requires glasses' : 'No example recorded',
            'No example recorded',
            `Fictional current address ${id}`,
            `Fictional permanent address ${id}`,
            `Fictional temporary address ${id}`,
            `Sample Mother ${id} · SAMPLE-NOT-A-REAL-NUMBER · Fictional teacher · Demo School · Fictional workplace address`,
            `Sample Father ${id} · SAMPLE-NOT-A-REAL-NUMBER · Fictional shopkeeper · Demo Market · Fictional workplace address`,
            `Sample Neighbor ${id} · SAMPLE-NOT-A-REAL-NUMBER · Fictional contact only`,
          ]);
          number += 1;
        }
      }
    }
  }

  downloadCsv('fictional-student-roster-demo-180.csv', rows);
}

function errorText(error: unknown) {
  const response = error as { response?: { data?: { message?: string | string[] } } };
  const message = response.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : message || 'Unknown error';
}

export function StudentRosterReportPage() {
  const [roster, setRoster] = useState<RosterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [gradeFilter, setGradeFilter] = useState<string | null>(null);
  const [sectionFilter, setSectionFilter] = useState<string | null>(null);
  const [limit, setLimit] = useState('10');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    void api.get<RosterResponse>('/students/roster-report')
      .then(({ data }) => {
        if (active) setRoster(data);
      })
      .catch((error: unknown) => {
        if (active) notifications.show({ title: 'Could not load student roster', message: errorText(error), color: 'red' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const sections = useMemo(() => [...new Set(
    (roster?.data || [])
      .filter((row) => !gradeFilter || row.className.match(/\d+/)?.[0] === gradeFilter)
      .map((row) => row.section),
  )].sort(), [gradeFilter, roster]);

  const activeSectionFilter = sectionFilter && sections.includes(sectionFilter)
    ? sectionFilter
    : null;
  const filteredRows = useMemo(() => (roster?.data || []).filter((row) => (
    (!gradeFilter || row.className.match(/\d+/)?.[0] === gradeFilter)
    && (!activeSectionFilter || row.section === activeSectionFilter)
  )), [activeSectionFilter, gradeFilter, roster]);
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / Number(limit)));
  const visibleRows = filteredRows.slice((page - 1) * Number(limit), page * Number(limit));

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">Confidential academic records</Text>
          <Title order={2}>Student roster report</Title>
        </div>
        <Group>
          <Button variant="light" leftSection={<IconDownload size={17} />} onClick={downloadFictionalSample}>
            Download fictional sample (180)
          </Button>
          <Button leftSection={<IconDownload size={17} />} disabled={!filteredRows.length} onClick={() => exportRows(filteredRows)}>
            Export actual records
          </Button>
        </Group>
      </div>

      <Alert icon={<IconShieldLock size={18} />} color="orange" title="Sensitive student and family information">
        This report contains health, contact, address, and employment details. Use it only for authorized school purposes and keep exported files secure. Missing fields are shown as “Not recorded”; no real records are invented.
      </Alert>

      <Group mt="md" mb="md" align="flex-end">
        <Badge variant="light" size="lg">Years: {roster?.academicYears.map((year) => year.name).join(' · ') || (loading ? 'Loading' : 'No years found')}</Badge>
        <Badge variant="light" size="lg">Maximum 30 rows per grade/section across both years</Badge>
        <Select label="Class" clearable value={gradeFilter} onChange={(value) => { setGradeFilter(value); setPage(1); }} data={['3', '4', '5'].map((grade) => ({ value: grade, label: `Class ${grade}` }))} />
        <Select label="Section" clearable value={activeSectionFilter} onChange={(value) => { setSectionFilter(value); setPage(1); }} data={sections} />
        <Select
          label="Rows per page"
          value={limit}
          onChange={(value) => {
            if (value) {
              setLimit(value);
              setPage(1);
            }
          }}
          data={[
            { value: '10', label: '10 per page' },
            { value: '20', label: '20 per page' },
            { value: '50', label: '50 per page' },
          ]}
        />
      </Group>

      <div className="table-card">
        <Table.ScrollContainer minWidth={2200}>
          <Table verticalSpacing="sm" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Year / class</Table.Th>
                <Table.Th>Student</Table.Th>
                <Table.Th>Blood</Table.Th>
                <Table.Th>Hobbies</Table.Th>
                <Table.Th>Physical health notes</Table.Th>
                <Table.Th>Mental health / support notes</Table.Th>
                <Table.Th>Current address</Table.Th>
                <Table.Th>Permanent address</Table.Th>
                <Table.Th>Temporary address</Table.Th>
                <Table.Th>Mother / stepmother</Table.Th>
                <Table.Th>Father / stepfather</Table.Th>
                <Table.Th>Other relatives / neighborhood</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {visibleRows.map((row, index) => {
                const family = familyColumns(row.parents);
                return (
                  <Table.Tr key={`${row.student._id}-${row.academicYear}-${row.className}-${row.section}-${index}`}>
                    <Table.Td>{(row.academicYears || [row.academicYear]).join(' · ')}<Text size="xs" c="dimmed">{row.className} · {row.section}</Text></Table.Td>
                    <Table.Td>{row.student.firstName} {row.student.middleName ? `${row.student.middleName} ` : ''}{row.student.lastName}<Text size="xs" c="dimmed">{row.student.admissionNumber}</Text></Table.Td>
                    <Table.Td>{row.student.bloodGroup || notRecorded}</Table.Td>
                    <Table.Td>{row.student.hobbies || notRecorded}</Table.Td>
                    <Table.Td>{row.student.physicalConditions || notRecorded}</Table.Td>
                    <Table.Td>{row.student.mentalHealthConditions || notRecorded}</Table.Td>
                    <Table.Td>{row.student.address || notRecorded}</Table.Td>
                    <Table.Td>{row.student.permanentAddress || notRecorded}</Table.Td>
                    <Table.Td>{row.student.temporaryAddress || notRecorded}</Table.Td>
                    <Table.Td>{family.mother}</Table.Td>
                    <Table.Td>{family.father}</Table.Td>
                    <Table.Td>{family.other}</Table.Td>
                  </Table.Tr>
                );
              })}
              {visibleRows.length === 0 && (
                <Table.Tr><Table.Td colSpan={12}><Text ta="center" c="dimmed" py="xl">{loading ? 'Loading roster…' : 'No enrolled students found for these academic years and sections.'}</Text></Table.Td></Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="space-between" p="md">
          <Text size="sm" c="dimmed">
            {filteredRows.length === 0 ? 0 : (page - 1) * Number(limit) + 1}–{Math.min(page * Number(limit), filteredRows.length)} of {filteredRows.length} enrollment rows
          </Text>
          <Pagination value={page} total={totalPages} onChange={setPage} />
        </Group>
      </div>
    </div>
  );
}
