import { useCallback, useEffect, useMemo, useState } from 'react';
import NepaliDate from 'nepali-date-converter';
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  MultiSelect,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import {
  IconBooks,
  IconCalendar,
  IconCheck,
  IconClock,
  IconExternalLink,
  IconPlus,
  IconSchool,
  IconTrash,
  IconUserPlus,
  IconUsers,
  IconHome,
} from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { formatNepaliDate } from '../lib/calendarDates';

type SubjectType = 'compulsory' | 'optional';
type BookDesignation = 'compulsory' | 'supplementary';
type TimetableDay = 'sunday' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';
type TimetableStatus = 'draft' | 'published';
type SessionType = 'morning_coaching' | 'regular' | 'evening_coaching';

const sessionTypes: Array<{ value: SessionType; label: string }> = [
  { value: 'morning_coaching', label: 'Morning coaching' },
  { value: 'regular', label: 'Regular school' },
  { value: 'evening_coaching', label: 'Evening coaching' },
];

function nepaliDateFromEnglish(value: string) {
  try {
    return new NepaliDate(new Date(`${value}T12:00:00`)).format('YYYY-MM-DD');
  } catch {
    return 'Outside supported Nepali date range';
  }
}

interface AcademicYear {
  _id: string;
  name: string;
  isCurrent?: boolean;
}

interface HouseRecord {
  _id: string;
  color: 'red' | 'blue' | 'green' | 'yellow';
  name: string;
  studentCount: number;
  coordinatorId?: string | EntityRef | null;
}

interface HouseCoordinatorOption {
  _id: string;
  displayName?: string;
  username?: string;
}

interface HouseStudentOption {
  _id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  admissionNumber: string;
  currentClassId?: EntityRef | string | null;
}

interface SchoolClass {
  _id: string;
  className: string;
  section: string;
  academicYear: string;
  isActive: boolean;
}

interface EntityRef {
  _id: string;
  name?: string;
  code?: string;
  className?: string;
  section?: string;
  employeeId?: string;
  periodNumber?: number;
  startTime?: string;
  endTime?: string;
  userId?: EntityRef | string;
  subjectType?: SubjectType;
  displayName?: string;
  username?: string;
}

interface SubjectRecord {
  _id: string;
  name: string;
  code: string;
  description?: string;
  subjectType?: SubjectType;
  classIds: string[];
  isActive: boolean;
  bookCount: number;
}

interface BookRecord {
  _id: string;
  title: string;
  author?: string;
  publisher?: string;
  edition?: string;
  publicationYear?: number;
  isbn?: string;
  designation: BookDesignation;
  subjectId: EntityRef | string;
  classIds: Array<EntityRef | string>;
  isActive: boolean;
}

interface TeacherProfile {
  _id: string;
  employeeId: string;
  qualification?: string;
  gender?: 'female' | 'male' | 'other';
  birthplace?: string;
  permanentAddress?: string;
  dateOfBirth?: string;
  userId: EntityRef | string;
}

interface TeacherAccount {
  userId: string;
  displayName?: string;
  username?: string;
  email?: string;
}

interface AcademicPeriod {
  _id: string;
  sessionType: SessionType;
  periodNumber: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

interface TeacherAssignment {
  _id: string;
  classId: EntityRef | string;
  subjectId: EntityRef | string;
  teacherId: TeacherProfile | string;
  isActive: boolean;
}

interface AllocationData {
  classes: SchoolClass[];
  subjects: SubjectRecord[];
  assignments: TeacherAssignment[];
  books: BookRecord[];
}

interface TimetableEntryRecord {
  dayOfWeek: TimetableDay;
  periodId: EntityRef | string;
  subjectId: EntityRef | string;
  teacherId: EntityRef | string;
}

interface TimetableRecord {
  _id: string;
  sessionType: SessionType;
  status: TimetableStatus;
  publishedAt?: string;
  classId: SchoolClass | string;
  entries: TimetableEntryRecord[];
}

interface TimetableEntryForm {
  dayOfWeek: TimetableDay;
  periodId: string;
  subjectId: string;
  teacherId: string;
}

interface SubjectForm {
  name: string;
  code: string;
  description: string;
  subjectType: SubjectType;
  classIds: string[];
}

interface BookForm {
  title: string;
  author: string;
  publisher: string;
  edition: string;
  publicationYear: number | '';
  isbn: string;
  subjectId: string;
  classIds: string[];
  designation: BookDesignation;
}

const days: Array<{ value: TimetableDay; label: string }> = [
  { value: 'sunday', label: 'Sunday' },
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
];

const emptySubjectForm: SubjectForm = {
  name: '',
  code: '',
  description: '',
  subjectType: 'compulsory',
  classIds: [],
};

const emptyBookForm: BookForm = {
  title: '',
  author: '',
  publisher: '',
  edition: '',
  publicationYear: '',
  isbn: '',
  subjectId: '',
  classIds: [],
  designation: 'compulsory',
};

function idOf(reference: EntityRef | string | null | undefined) {
  return typeof reference === 'string' ? reference : reference?._id || '';
}

function userLabel(reference: EntityRef | string | null | undefined) {
  if (!reference || typeof reference === 'string') return 'Teacher';
  return reference.displayName || reference.username || 'Teacher';
}

function errorMessage(error: unknown) {
  const response = error as { response?: { data?: { message?: string | string[] } } };
  const message = response.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : message || 'Unknown error';
}

function notifyError(title: string, error: unknown) {
  notifications.show({ title, message: errorMessage(error), color: 'red' });
}

export function AcademicManagementPage() {
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [selectedYearId, setSelectedYearId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [sessionType, setSessionType] = useState<SessionType>('regular');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string | null>('subjects-books');
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [houses, setHouses] = useState<HouseRecord[]>([]);
  const [houseCoordinators, setHouseCoordinators] = useState<HouseCoordinatorOption[]>([]);
  const [activeHouse, setActiveHouse] = useState<HouseRecord | null>(null);
  const [houseStudentOptions, setHouseStudentOptions] = useState<HouseStudentOption[]>([]);
  const [houseStudentIds, setHouseStudentIds] = useState<string[]>([]);
  const [houseModalLoading, setHouseModalLoading] = useState(false);
  const [savingHouseMembers, setSavingHouseMembers] = useState(false);
  const [books, setBooks] = useState<BookRecord[]>([]);
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [teacherAccounts, setTeacherAccounts] = useState<TeacherAccount[]>([]);
  const [allocationData, setAllocationData] = useState<AllocationData | null>(null);
  const [periods, setPeriods] = useState<AcademicPeriod[]>([]);
  const [publishedTimetables, setPublishedTimetables] = useState<TimetableRecord[]>([]);
  const [timetableId, setTimetableId] = useState<string | null>(null);
  const [timetableStatus, setTimetableStatus] = useState<TimetableStatus>('draft');
  const [timetableEntries, setTimetableEntries] = useState<TimetableEntryForm[]>([]);
  const [savingCell, setSavingCell] = useState<string | null>(null);

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectRecord | null>(null);
  const [subjectForm, setSubjectForm] = useState<SubjectForm>(emptySubjectForm);
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<BookRecord | null>(null);
  const [bookForm, setBookForm] = useState<BookForm>(emptyBookForm);
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [teacherForm, setTeacherForm] = useState({
    userId: '',
    employeeId: '',
    qualification: '',
    gender: '',
    birthplace: '',
    permanentAddress: '',
    dateOfBirth: '',
  });
  const selectedYear = years.find((year) => year._id === selectedYearId);
  const yearClasses = useMemo(
    () => classes.filter((schoolClass) => schoolClass.academicYear === selectedYear?.name && schoolClass.isActive),
    [classes, selectedYear?.name],
  );
  const selectedClass = yearClasses.find((schoolClass) => schoolClass._id === selectedClassId) || yearClasses[0];
  const activeClassId = selectedClass?._id || '';
  const subjectSections = yearClasses.filter((schoolClass) => schoolClass.className === selectedClass?.className);
  const activePeriods = periods.filter((period) => period.isActive);
  const currentSubjects = subjects.filter((subject) => subject.isActive);
  const assignmentRows = allocationData?.assignments || [];
  const allocationSubjects = allocationData?.subjects || [];
  const allocationClasses = allocationData?.classes || [];
  const allocationBooks = allocationData?.books || [];

  const loadBaseData = useCallback(async () => {
    setLoading(true);
    try {
      const [yearResponse, classResponse, teacherResponse, teacherAccountResponse] = await Promise.all([
        api.get<{ data: AcademicYear[] }>('/academic-years', { params: { page: 1, limit: 100 } }),
        api.get<{ data: SchoolClass[] }>('/classes', { params: { page: 1, limit: 100 } }),
        api.get<TeacherProfile[]>('/academic-management/teachers'),
        api.get<TeacherAccount[]>('/academic-management/teacher-accounts'),
      ]);
      setYears(yearResponse.data.data);
      setClasses(classResponse.data.data);
      setTeachers(teacherResponse.data);
      setTeacherAccounts(teacherAccountResponse.data);
      const currentYear = yearResponse.data.data.find((year) => year.isCurrent) || yearResponse.data.data[0];
      setSelectedYearId((current) => current || currentYear?._id || '');
    } catch (error: unknown) {
      notifyError('Could not load academic setup', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadBaseData(), 0);
    return () => window.clearTimeout(timer);
  }, [loadBaseData]);

  useEffect(() => {
    Promise.all([api.get<HouseRecord[]>('/houses'), api.get<HouseCoordinatorOption[]>('/houses/coordinators')])
      .then(([houseResponse, coordinatorResponse]) => { setHouses(houseResponse.data); setHouseCoordinators(coordinatorResponse.data); })
      .catch((error: unknown) => notifyError('Could not load houses', error));
  }, []);

  const openHouseMembers = async (house: HouseRecord) => {
    setActiveHouse(house);
    setHouseModalLoading(true);
    try {
      const [studentResponse, memberResponse] = await Promise.all([
        api.get<{ data: HouseStudentOption[] }>('/students', { params: { page: 1, limit: 100, status: 'active', sortBy: 'firstName', sortOrder: 'asc' } }),
        api.get<HouseStudentOption[]>(`/houses/${house._id}/members`),
      ]);
      setHouseStudentOptions(studentResponse.data.data);
      setHouseStudentIds(memberResponse.data.map((student) => student._id));
    } catch (error: unknown) {
      notifyError('Could not load house members', error);
    } finally {
      setHouseModalLoading(false);
    }
  };

  const saveHouseMembers = async () => {
    if (!activeHouse) return;
    setSavingHouseMembers(true);
    try {
      await api.put(`/houses/${activeHouse._id}/members`, { studentIds: houseStudentIds });
      const { data } = await api.get<HouseRecord[]>('/houses');
      setHouses(data);
      setActiveHouse(null);
      notifications.show({ title: 'House membership saved', message: `${activeHouse.name} now has ${houseStudentIds.length} assigned students.`, color: 'teal' });
    } catch (error: unknown) {
      notifyError('Could not save house members', error);
    } finally {
      setSavingHouseMembers(false);
    }
  };

  const loadSubjectsAndBooks = useCallback(async () => {
    if (!activeClassId) {
      setSubjects([]);
      setBooks([]);
      return;
    }
    try {
      const [subjectResponse, bookResponse] = await Promise.all([
        api.get<SubjectRecord[]>('/academic-management/subjects', { params: { classId: activeClassId } }),
        api.get<BookRecord[]>('/academic-management/books', { params: { classId: activeClassId } }),
      ]);
      setSubjects(subjectResponse.data);
      setBooks(bookResponse.data);
    } catch (error: unknown) {
      notifyError('Could not load class subjects and books', error);
    }
  }, [activeClassId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadSubjectsAndBooks(), 0);
    return () => window.clearTimeout(timer);
  }, [loadSubjectsAndBooks]);

  const selectedClassName = selectedClass?.className || '';
  const loadAllocations = useCallback(async () => {
    if (!selectedClassName || !selectedYearId) {
      setAllocationData(null);
      return;
    }
    try {
      const { data } = await api.get<AllocationData>('/academic-management/allocations', {
        params: { className: selectedClassName, academicYearId: selectedYearId },
      });
      setAllocationData(data);
    } catch (error: unknown) {
      notifyError('Could not load teacher allocations', error);
    }
  }, [selectedClassName, selectedYearId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadAllocations(), 0);
    return () => window.clearTimeout(timer);
  }, [loadAllocations]);

  const loadPeriods = useCallback(async () => {
    if (!selectedYearId) {
      setPeriods([]);
      return;
    }
    try {
      const { data } = await api.get<AcademicPeriod[]>('/academic-management/periods', {
        params: { academicYearId: selectedYearId, sessionType },
      });
      setPeriods(data);
    } catch (error: unknown) {
      notifyError('Could not load periods', error);
    }
  }, [selectedYearId, sessionType]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadPeriods(), 0);
    return () => window.clearTimeout(timer);
  }, [loadPeriods]);

  const loadCurrentTimetable = useCallback(async () => {
    if (!selectedYearId || !activeClassId) {
      setTimetableId(null);
      setTimetableStatus('draft');
      setTimetableEntries([]);
      return;
    }
    try {
      const { data } = await api.get<TimetableRecord | null>(
        `/academic-management/timetables/class/${activeClassId}`,
        { params: { academicYearId: selectedYearId, sessionType } },
      );
      setTimetableId(data?._id || null);
      setTimetableStatus(data?.status || 'draft');
      setTimetableEntries((data?.entries || []).map((entry) => ({
        dayOfWeek: entry.dayOfWeek,
        periodId: idOf(entry.periodId),
        subjectId: idOf(entry.subjectId),
        teacherId: idOf(entry.teacherId),
      })));
    } catch (error: unknown) {
      notifyError('Could not load this timetable', error);
    }
  }, [activeClassId, selectedYearId, sessionType]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadCurrentTimetable(), 0);
    return () => window.clearTimeout(timer);
  }, [loadCurrentTimetable]);

  const loadPublishedTimetables = useCallback(async () => {
    if (!selectedYearId) {
      setPublishedTimetables([]);
      return;
    }
    try {
      const { data } = await api.get<TimetableRecord[]>('/academic-management/timetables', {
        params: { academicYearId: selectedYearId, status: 'published', sessionType },
      });
      setPublishedTimetables(data);
    } catch (error: unknown) {
      notifyError('Could not load published timetables', error);
    }
  }, [selectedYearId, sessionType]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadPublishedTimetables(), 0);
    return () => window.clearTimeout(timer);
  }, [loadPublishedTimetables]);

  const openSubjectForm = (subject?: SubjectRecord) => {
    setEditingSubject(subject || null);
    setSubjectForm(subject
      ? {
          name: subject.name,
          code: subject.code,
          description: subject.description || '',
          subjectType: subject.subjectType || 'compulsory',
          classIds: subject.classIds,
        }
      : { ...emptySubjectForm, classIds: subjectSections.map((schoolClass) => schoolClass._id) });
    setSubjectModalOpen(true);
  };

  const saveSubject = async () => {
    try {
      if (editingSubject) {
        await api.patch(`/academic-management/subjects/${editingSubject._id}`, subjectForm);
      } else {
        await api.post('/academic-management/subjects', subjectForm);
      }
      notifications.show({ title: editingSubject ? 'Subject updated' : 'Subject created', message: 'The subject list is up to date', color: 'teal' });
      setSubjectModalOpen(false);
      await Promise.all([loadSubjectsAndBooks(), loadAllocations()]);
    } catch (error: unknown) {
      notifyError('Could not save subject', error);
    }
  };

  const setSubjectActive = async (subject: SubjectRecord) => {
    try {
      await api.patch(`/academic-management/subjects/${subject._id}`, { isActive: !subject.isActive });
      notifications.show({ title: 'Subject status updated', message: `${subject.name} is now ${subject.isActive ? 'inactive' : 'active'}`, color: 'teal' });
      await Promise.all([loadSubjectsAndBooks(), loadAllocations()]);
    } catch (error: unknown) {
      notifyError('Could not update subject status', error);
    }
  };

  const openBookForm = (book?: BookRecord) => {
    setEditingBook(book || null);
    setBookForm(book
      ? {
          title: book.title,
          author: book.author || '',
          publisher: book.publisher || '',
          edition: book.edition || '',
          publicationYear: book.publicationYear || '',
          isbn: book.isbn || '',
          subjectId: idOf(book.subjectId),
          classIds: book.classIds.map(idOf),
          designation: book.designation,
        }
      : {
          ...emptyBookForm,
          classIds: subjectSections.map((schoolClass) => schoolClass._id),
          subjectId: currentSubjects[0]?._id || '',
        });
    setBookModalOpen(true);
  };

  const saveBook = async () => {
    const payload = {
      ...bookForm,
      publicationYear: bookForm.publicationYear === '' ? undefined : bookForm.publicationYear,
    };
    try {
      if (editingBook) {
        await api.patch(`/academic-management/books/${editingBook._id}`, payload);
      } else {
        await api.post('/academic-management/books', payload);
      }
      notifications.show({ title: editingBook ? 'Book updated' : 'Book added', message: 'The class book list is up to date', color: 'teal' });
      setBookModalOpen(false);
      await Promise.all([loadSubjectsAndBooks(), loadAllocations()]);
    } catch (error: unknown) {
      notifyError('Could not save book', error);
    }
  };

  const setBookActive = async (book: BookRecord) => {
    try {
      await api.patch(`/academic-management/books/${book._id}`, { isActive: !book.isActive });
      notifications.show({ title: 'Book status updated', message: `${book.title} is now ${book.isActive ? 'inactive' : 'active'}`, color: 'teal' });
      await Promise.all([loadSubjectsAndBooks(), loadAllocations()]);
    } catch (error: unknown) {
      notifyError('Could not update book status', error);
    }
  };

  const createTeacherProfile = async () => {
    try {
      await api.post('/academic-management/teachers', {
        ...teacherForm,
        gender: teacherForm.gender || undefined,
        dateOfBirth: teacherForm.dateOfBirth || undefined,
      });
      notifications.show({ title: 'Teacher profile created', message: 'The teacher can now be allocated to class sections', color: 'teal' });
      setTeacherModalOpen(false);
      setTeacherForm({ userId: '', employeeId: '', qualification: '', gender: '', birthplace: '', permanentAddress: '', dateOfBirth: '' });
      await loadBaseData();
    } catch (error: unknown) {
      notifyError('Could not create teacher profile', error);
    }
  };

  const saveAllocation = async (classId: string, subjectId: string, teacherId: string | null) => {
    const key = `${classId}:${subjectId}`;
    setSavingCell(key);
    try {
      if (teacherId) {
        await api.post('/academic-management/assignments', { classId, subjectId, teacherId });
      } else {
        const existing = assignmentRows.find((assignment) => (
          idOf(assignment.classId) === classId && idOf(assignment.subjectId) === subjectId
        ));
        if (existing) await api.delete(`/academic-management/assignments/${classId}/${subjectId}`);
      }
      await loadAllocations();
    } catch (error: unknown) {
      notifyError('Could not save teacher allocation', error);
    } finally {
      setSavingCell(null);
    }
  };

  const assignmentFor = (classId: string, subjectId: string) => assignmentRows.find((assignment) => (
    idOf(assignment.classId) === classId && idOf(assignment.subjectId) === subjectId
  ));

  const teacherOptions = teachers.map((teacher) => ({
    value: teacher._id,
    label: `${userLabel(teacher.userId)} · ${teacher.employeeId}`,
  }));

  const saveTimetable = async () => {
    if (!activeClassId || !selectedYearId) return;
    try {
      const { data } = await api.put<TimetableRecord>(
        `/academic-management/timetables/class/${activeClassId}`,
        { academicYearId: selectedYearId, sessionType, entries: timetableEntries },
      );
      setTimetableId(data._id);
      setTimetableStatus(data.status);
      notifications.show({ title: 'Timetable saved as draft', message: 'The schedule passed allocation and conflict checks', color: 'teal' });
      await Promise.all([loadCurrentTimetable(), loadPublishedTimetables()]);
    } catch (error: unknown) {
      notifyError('Could not save timetable', error);
    }
  };

  const publishTimetable = async () => {
    if (!activeClassId || !selectedYearId || !timetableEntries.length || !timetableCanSave) return;
    try {
      const { data: draft } = await api.put<TimetableRecord>(
        `/academic-management/timetables/class/${activeClassId}`,
        { academicYearId: selectedYearId, sessionType, entries: timetableEntries },
      );
      setTimetableId(draft._id);
      await api.patch(`/academic-management/timetables/${draft._id}/publish`);
      notifications.show({ title: 'Timetable published', message: 'The validated timetable is now published', color: 'teal' });
      await Promise.all([loadCurrentTimetable(), loadPublishedTimetables()]);
    } catch (error: unknown) {
      notifyError('Could not publish timetable', error);
    }
  };

  const unpublishTimetable = async () => {
    if (!timetableId) return;
    try {
      await api.patch(`/academic-management/timetables/${timetableId}/unpublish`);
      notifications.show({ title: 'Timetable unpublished', message: 'It is now available for editing', color: 'yellow' });
      await Promise.all([loadCurrentTimetable(), loadPublishedTimetables()]);
    } catch (error: unknown) {
      notifyError('Could not unpublish timetable', error);
    }
  };

  const addTimetableEntry = () => {
    if (!activeClassId || !activePeriods.length || !currentSubjects.length || !teachers.length) {
      notifications.show({
        title: 'Timetable options are missing',
        message: 'Add an active subject to this class and create at least one teacher profile first.',
        color: 'yellow',
      });
      return;
    }
    setTimetableEntries((entries) => [
      ...entries,
      {
        dayOfWeek: 'monday',
        periodId: activePeriods[0]._id,
        subjectId: currentSubjects[0]._id,
        teacherId: teachers[0]._id,
      },
    ]);
  };

  const updateTimetableEntry = (index: number, patch: Partial<TimetableEntryForm>) => {
    setTimetableEntries((entries) => entries.map((entry, entryIndex) => {
      if (entryIndex !== index) return entry;
      return { ...entry, ...patch };
    }));
  };

  const timetableCanSave = timetableEntries.every((entry) => (
    entry.dayOfWeek && entry.periodId && entry.subjectId && entry.teacherId
  ));

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <Text c="dimmed" size="sm">Academic year preparation</Text>
          <Title order={2}>Academic management</Title>
          <Text c="dimmed" size="sm" mt={4}>Set curriculum, books, section allocations and periods before publishing timetables.</Text>
        </div>
        <Group>
          <Button component={Link} to="/master-timetable" variant="light" leftSection={<IconExternalLink size={17} />}>
            Master timetable
          </Button>
          <Button component={Link} to="/classes" variant="light" leftSection={<IconSchool size={17} />}>
            Manage classes & sections
          </Button>
        </Group>
      </div>

      <Card className="student-filter-panel" padding="lg" radius="lg" withBorder mb="lg">
        <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
          <Select
            label="Academic year"
            searchable
            value={selectedYearId || null}
            onChange={(value) => setSelectedYearId(value || '')}
            data={years.map((year) => ({ value: year._id, label: `${year.name}${year.isCurrent ? ' · Current' : ''}` }))}
            placeholder="Select an academic year"
          />
          <Select
            label="Class / section"
            searchable
            value={activeClassId || null}
            onChange={(value) => setSelectedClassId(value || '')}
            data={yearClasses.map((schoolClass) => ({
              value: schoolClass._id,
              label: `${schoolClass.className} · ${schoolClass.section}`,
            }))}
            placeholder="Select a class section"
            disabled={!selectedYearId}
          />
          <Select
            label="School session"
            value={sessionType}
            onChange={(value) => value && setSessionType(value as SessionType)}
            data={sessionTypes}
          />
        </SimpleGrid>
      </Card>

      {!loading && (!years.length || !yearClasses.length) && (
        <Alert color="yellow" title="Academic records are required">
          Create an academic year and its class sections before configuring subjects or timetables.
        </Alert>
      )}

      <Tabs value={activeTab} onChange={setActiveTab} keepMounted={false}>
        <Tabs.List mb="md">
          <Tabs.Tab value="subjects-books" leftSection={<IconBooks size={16} />}>Subjects & books</Tabs.Tab>
          <Tabs.Tab value="teachers" leftSection={<IconUsers size={16} />}>Teachers</Tabs.Tab>
          <Tabs.Tab value="allocations" leftSection={<IconCheck size={16} />}>Section allocations</Tabs.Tab>
          <Tabs.Tab value="periods" leftSection={<IconClock size={16} />}>Periods</Tabs.Tab>
          <Tabs.Tab value="timetable" leftSection={<IconCalendar size={16} />}>Timetable builder</Tabs.Tab>
          <Tabs.Tab value="published" leftSection={<IconSchool size={16} />}>Published timetables</Tabs.Tab>
          <Tabs.Tab value="houses" leftSection={<IconHome size={16} />}>Houses</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="subjects-books">
          <SimpleGrid cols={{ base: 1, xl: 2 }} spacing="lg">
            <Card className="table-card" padding="lg" radius="lg" withBorder>
              <Group justify="space-between" mb="md">
                <div>
                  <Title order={4}>Subjects</Title>
                  <Text size="sm" c="dimmed">{selectedClass?.className || 'Selected class'} · compulsory and optional</Text>
                </div>
                <Button leftSection={<IconPlus size={16} />} onClick={() => openSubjectForm()} disabled={!subjectSections.length}>Add subject</Button>
              </Group>
              <Table.ScrollContainer minWidth={560}>
                <Table verticalSpacing="sm" highlightOnHover>
                  <Table.Thead><Table.Tr><Table.Th>Subject</Table.Th><Table.Th>Type</Table.Th><Table.Th>Books</Table.Th><Table.Th>Status</Table.Th><Table.Th /></Table.Tr></Table.Thead>
                  <Table.Tbody>
                    {subjects.map((subject) => (
                      <Table.Tr key={subject._id}>
                        <Table.Td><Text fw={600}>{subject.name}</Text><Text size="xs" c="dimmed">{subject.code}</Text></Table.Td>
                        <Table.Td><Badge variant="light" color={subject.subjectType === 'optional' ? 'violet' : 'blue'}>{subject.subjectType || 'compulsory'}</Badge></Table.Td>
                        <Table.Td>{subject.bookCount}</Table.Td>
                        <Table.Td><Badge color={subject.isActive ? 'teal' : 'gray'}>{subject.isActive ? 'Active' : 'Inactive'}</Badge></Table.Td>
                        <Table.Td>
                          <Group gap="xs" wrap="nowrap">
                            <Button size="xs" variant="subtle" onClick={() => openSubjectForm(subject)}>Edit</Button>
                            <Button size="xs" variant="light" color={subject.isActive ? 'gray' : 'teal'} onClick={() => void setSubjectActive(subject)}>
                              {subject.isActive ? 'Deactivate' : 'Activate'}
                            </Button>
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                    {!subjects.length && <Table.Tr><Table.Td colSpan={5}><Text ta="center" c="dimmed" py="xl">No subjects for this section yet.</Text></Table.Td></Table.Tr>}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            </Card>

            <Card className="table-card" padding="lg" radius="lg" withBorder>
              <Group justify="space-between" mb="md">
                <div>
                  <Title order={4}>Books</Title>
                  <Text size="sm" c="dimmed">Book totals come from saved book records.</Text>
                </div>
                <Button leftSection={<IconPlus size={16} />} onClick={() => openBookForm()} disabled={!currentSubjects.length}>Add book</Button>
              </Group>
              <Table.ScrollContainer minWidth={650}>
                <Table verticalSpacing="sm" highlightOnHover>
                  <Table.Thead><Table.Tr><Table.Th>Book</Table.Th><Table.Th>Subject</Table.Th><Table.Th>Publisher / edition</Table.Th><Table.Th>Kind</Table.Th><Table.Th /></Table.Tr></Table.Thead>
                  <Table.Tbody>
                    {books.map((book) => (
                      <Table.Tr key={book._id}>
                        <Table.Td>
                          <Text fw={600}>{book.title}</Text>
                          <Text size="xs" c="dimmed">{[book.author, book.publicationYear, book.isbn ? `ISBN ${book.isbn}` : ''].filter(Boolean).join(' · ') || 'No author details'}</Text>
                        </Table.Td>
                        <Table.Td>{typeof book.subjectId === 'string' ? 'Subject' : book.subjectId.name}</Table.Td>
                        <Table.Td>{[book.publisher, book.edition].filter(Boolean).join(' · ') || 'Not recorded'}</Table.Td>
                        <Table.Td><Badge variant="light" color={book.designation === 'supplementary' ? 'orange' : 'blue'}>{book.designation === 'supplementary' ? 'Supplementary' : 'Compulsory'}</Badge></Table.Td>
                        <Table.Td>
                          <Group gap="xs" wrap="nowrap">
                            <Button size="xs" variant="subtle" onClick={() => openBookForm(book)}>Edit</Button>
                            <Button size="xs" variant="light" color={book.isActive ? 'gray' : 'teal'} onClick={() => void setBookActive(book)}>
                              {book.isActive ? 'Deactivate' : 'Activate'}
                            </Button>
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                    {!books.length && <Table.Tr><Table.Td colSpan={5}><Text ta="center" c="dimmed" py="xl">No books recorded for this section.</Text></Table.Td></Table.Tr>}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            </Card>
          </SimpleGrid>
        </Tabs.Panel>

        <Tabs.Panel value="teachers">
          <Card className="table-card" padding="lg" radius="lg" withBorder>
            <Group justify="space-between" mb="md">
              <div>
                <Title order={4}>Teacher profiles</Title>
                <Text size="sm" c="dimmed">Link teacher accounts to staff IDs before allocating them to sections.</Text>
              </div>
              <Button leftSection={<IconUserPlus size={16} />} onClick={() => setTeacherModalOpen(true)} disabled={!teacherAccounts.length}>
                Add teacher profile
              </Button>
            </Group>
            {!teacherAccounts.length && !teachers.length && (
              <Alert color="yellow" mb="md">Create user accounts with the Teacher role first; they will appear here for staff-profile setup.</Alert>
            )}
            <Table.ScrollContainer minWidth={650}>
              <Table verticalSpacing="sm" highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Teacher</Table.Th><Table.Th>Employee ID</Table.Th><Table.Th>Qualification</Table.Th><Table.Th>Status</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {teachers.map((teacher) => (
                    <Table.Tr key={teacher._id}>
                      <Table.Td><Text fw={600}>{userLabel(teacher.userId)}</Text></Table.Td>
                      <Table.Td>{teacher.employeeId}</Table.Td>
                      <Table.Td>{teacher.qualification || 'Not recorded'}</Table.Td>
                      <Table.Td><Badge color="teal">Active</Badge></Table.Td>
                    </Table.Tr>
                  ))}
                  {!teachers.length && <Table.Tr><Table.Td colSpan={4}><Text ta="center" c="dimmed" py="xl">No teacher profiles yet.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="allocations">
          <Card className="table-card" padding="lg" radius="lg" withBorder>
            <Group justify="space-between" mb="md">
              <div>
                <Title order={4}>Section-wise teacher allocation</Title>
                <Text size="sm" c="dimmed">Assign teachers independently for each subject and section. Optional subjects without a teacher are not offered.</Text>
              </div>
              <Badge variant="light" size="lg">{allocationClasses.length} sections</Badge>
            </Group>
            {!teachers.length && (
              <Alert color="yellow" mb="md" title="Teacher profiles needed">Add teacher profiles before making section allocations.</Alert>
            )}
            <Table.ScrollContainer minWidth={Math.max(800, 360 + allocationClasses.length * 240)}>
              <Table verticalSpacing="md" highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Subject</Table.Th>
                    {allocationClasses.map((schoolClass) => <Table.Th key={schoolClass._id}>{schoolClass.className} · {schoolClass.section}</Table.Th>)}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {allocationSubjects.map((subject) => (
                    <Table.Tr key={subject._id}>
                      <Table.Td>
                        <Text fw={600}>{subject.name}</Text>
                        <Badge size="xs" variant="light" color={subject.subjectType === 'optional' ? 'violet' : 'blue'}>{subject.subjectType || 'compulsory'}</Badge>
                      </Table.Td>
                      {allocationClasses.map((schoolClass) => {
                        const assignment = assignmentFor(schoolClass._id, subject._id);
                        const key = `${schoolClass._id}:${subject._id}`;
                        const cellBooks = allocationBooks.filter((book) => (
                          idOf(book.subjectId) === subject._id
                          && book.classIds.some((classId) => idOf(classId) === schoolClass._id)
                        ));
                        return (
                          <Table.Td key={schoolClass._id}>
                            <Select
                              aria-label={`${subject.name} teacher for ${schoolClass.className} ${schoolClass.section}`}
                              placeholder={subject.subjectType === 'optional' ? 'Not offered' : 'Unassigned'}
                              data={teacherOptions}
                              value={assignment ? idOf(assignment.teacherId) : null}
                              onChange={(teacherId) => void saveAllocation(schoolClass._id, subject._id, teacherId)}
                              disabled={!teachers.length || savingCell === key}
                              searchable
                              clearable
                            />
                            {cellBooks.length > 0 && (
                              <Text size="xs" c="dimmed" mt={5} lineClamp={2}>
                                Books: {cellBooks.map((book) => book.title).join(', ')}
                              </Text>
                            )}
                          </Table.Td>
                        );
                      })}
                    </Table.Tr>
                  ))}
                  {!allocationSubjects.length && <Table.Tr><Table.Td colSpan={Math.max(1, allocationClasses.length + 1)}><Text ta="center" c="dimmed" py="xl">Add subjects for this class before allocating teachers.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="periods">
          <Card className="table-card" padding="lg" radius="lg" withBorder>
            <Group justify="space-between" mb="md">
              <div>
                <Title order={4}>School-wide period configuration</Title>
                <Text size="sm" c="dimmed">Set grade period counts and adjust daily time intervals in Period settings.</Text>
              </div>
              <Button component={Link} to="/period-settings" rightSection={<IconExternalLink size={16} />}>
                Open period settings
              </Button>
            </Group>
            <Table.ScrollContainer minWidth={600}>
              <Table verticalSpacing="sm" highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Period</Table.Th><Table.Th>Start</Table.Th><Table.Th>End</Table.Th></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {periods.map((period) => (
                    <Table.Tr key={period._id}>
                      <Table.Td>{period.periodNumber}</Table.Td>
                      <Table.Td>{period.startTime}</Table.Td>
                      <Table.Td>{period.endTime}</Table.Td>
                    </Table.Tr>
                  ))}
                  {!periods.length && <Table.Tr><Table.Td colSpan={3}><Text ta="center" c="dimmed" py="xl">Configure periods before creating a timetable.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="timetable">
          <Card className="table-card" padding="lg" radius="lg" withBorder>
            <Group justify="space-between" mb="md" align="flex-start">
              <div>
                <Title order={4}>Timetable builder</Title>
                <Text size="sm" c="dimmed">{selectedClass ? `${selectedClass.className} · Section ${selectedClass.section} · ${selectedYear?.name} · ${sessionTypes.find((session) => session.value === sessionType)?.label}` : 'Select a class section above.'}</Text>
              </div>
              <Group>
                <Badge color={timetableStatus === 'published' ? 'teal' : 'yellow'} variant="light" size="lg">
                  {timetableStatus === 'published' ? 'Published' : 'Draft'}
                </Badge>
                {timetableStatus === 'published' ? (
                  <Button variant="light" color="orange" onClick={() => void unpublishTimetable()}>Unpublish to edit</Button>
                ) : (
                  <>
                    <Button variant="light" onClick={() => void saveTimetable()} disabled={!activeClassId || !timetableCanSave}>Save draft</Button>
                    <Button onClick={() => void publishTimetable()} disabled={!activeClassId || !timetableEntries.length || !timetableCanSave}>Publish</Button>
                  </>
                )}
              </Group>
            </Group>
            {(!activePeriods.length || !currentSubjects.length || !teachers.length) && (
              <Alert color="yellow" mb="md" title="Complete setup first">
                Configure active periods, add subjects to this section, and create teacher profiles before building its timetable.
              </Alert>
            )}
            <Table.ScrollContainer minWidth={760}>
              <Table verticalSpacing="sm">
                <Table.Thead><Table.Tr><Table.Th>Day</Table.Th><Table.Th>Period</Table.Th><Table.Th>Subject</Table.Th><Table.Th>Teacher</Table.Th><Table.Th /></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {timetableEntries.map((entry, index) => {
                    return (
                      <Table.Tr key={`${index}-${entry.periodId}`}>
                        <Table.Td>
                          <Select data={days} value={entry.dayOfWeek} onChange={(value) => value && updateTimetableEntry(index, { dayOfWeek: value as TimetableDay })} disabled={timetableStatus === 'published'} />
                        </Table.Td>
                        <Table.Td>
                          <Select
                            data={activePeriods.map((period) => ({ value: period._id, label: `Period ${period.periodNumber} (${period.startTime}–${period.endTime})` }))}
                            value={entry.periodId || null}
                            onChange={(value) => updateTimetableEntry(index, { periodId: value || '' })}
                            disabled={timetableStatus === 'published'}
                          />
                        </Table.Td>
                        <Table.Td>
                          <Select
                            data={currentSubjects.map((subject) => ({ value: subject._id, label: subject.name }))}
                            value={entry.subjectId || null}
                            onChange={(value) => updateTimetableEntry(index, { subjectId: value || '' })}
                            disabled={timetableStatus === 'published'}
                          />
                        </Table.Td>
                        <Table.Td>
                          <Select
                            data={teacherOptions}
                            value={entry.teacherId || null}
                            onChange={(value) => updateTimetableEntry(index, { teacherId: value || '' })}
                            searchable
                            placeholder="Choose teacher"
                            disabled={timetableStatus === 'published'}
                          />
                        </Table.Td>
                        <Table.Td>
                          {timetableStatus !== 'published' && (
                            <ActionIcon
                              variant="light"
                              color="red"
                              aria-label="Remove timetable period"
                              onClick={() => setTimetableEntries((entries) => entries.filter((_, entryIndex) => entryIndex !== index))}
                            >
                              <IconTrash size={16} />
                            </ActionIcon>
                          )}
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                  {!timetableEntries.length && <Table.Tr><Table.Td colSpan={5}><Text ta="center" c="dimmed" py="xl">No timetable periods added yet.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
            {timetableStatus !== 'published' && (
              <Button mt="md" variant="light" leftSection={<IconPlus size={16} />} onClick={addTimetableEntry} disabled={!activePeriods.length || !currentSubjects.length || !teachers.length}>
                Add timetable period
              </Button>
            )}
            <Text size="xs" c="dimmed" mt="md">Choose any active class subject and teacher for each period. Publishing checks teacher clashes and limits each teacher to six periods per day.</Text>
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="published">
          <Card className="table-card" padding="lg" radius="lg" withBorder>
            <Group justify="space-between" mb="md">
              <div>
                <Title order={4}>Published timetables</Title>
                <Text size="sm" c="dimmed">Published schedules for {sessionTypes.find((session) => session.value === sessionType)?.label.toLowerCase()}.</Text>
              </div>
              <Group>
                <Button component={Link} to="/master-timetable" variant="light" leftSection={<IconExternalLink size={16} />}>
                  Open master view
                </Button>
                <Button variant="light" onClick={() => setActiveTab('timetable')}>
                  Open timetable builder
                </Button>
              </Group>
            </Group>
            <Table.ScrollContainer minWidth={600}>
              <Table verticalSpacing="sm" highlightOnHover>
                <Table.Thead><Table.Tr><Table.Th>Class / section</Table.Th><Table.Th>Academic year</Table.Th><Table.Th>Session</Table.Th><Table.Th>Periods</Table.Th><Table.Th>Published</Table.Th><Table.Th /></Table.Tr></Table.Thead>
                <Table.Tbody>
                  {publishedTimetables.map((timetable) => {
                    const schoolClass = timetable.classId as SchoolClass;
                    return (
                      <Table.Tr key={timetable._id}>
                        <Table.Td fw={600}>{schoolClass.className} · {schoolClass.section}</Table.Td>
                        <Table.Td>{schoolClass.academicYear}</Table.Td>
                        <Table.Td>{sessionTypes.find((session) => session.value === timetable.sessionType)?.label || 'Regular school'}</Table.Td>
                        <Table.Td>{timetable.entries.length}</Table.Td>
                        <Table.Td>{timetable.publishedAt ? formatNepaliDate(timetable.publishedAt) : '—'}</Table.Td>
                        <Table.Td>
                          <Button size="xs" variant="light" onClick={() => {
                            setSelectedClassId(schoolClass._id);
                            setActiveTab('timetable');
                          }}>View / edit</Button>
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                  {!publishedTimetables.length && <Table.Tr><Table.Td colSpan={6}><Text ta="center" c="dimmed" py="xl">No timetables have been published for this year and session.</Text></Table.Td></Table.Tr>}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Card>
        </Tabs.Panel>
        <Tabs.Panel value="houses">
          <Card className="table-card" padding="lg" radius="lg" withBorder>
            <Group justify="space-between" mb="md">
              <div><Title order={4}>School houses</Title><Text size="sm" c="dimmed" mt={4}>Assign students and a house coordinator, then select a house in quiz competitions.</Text></div>
              <Badge variant="light">{houses.length} houses</Badge>
            </Group>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
              {houses.map((house) => <Card key={house._id} withBorder radius="md" padding="lg">
                <Group gap="sm"><span style={{ width: 14, height: 14, borderRadius: 99, background: `var(--mantine-color-${house.color}-6)` }} /><Title order={5}>{house.name}</Title></Group>
                <Text size="sm" c="dimmed" mt="sm">{house.studentCount} students assigned</Text>
                <Select label="House coordinator" placeholder="Assign coordinator" clearable mt="sm" value={typeof house.coordinatorId === 'string' ? house.coordinatorId : house.coordinatorId?._id || null} data={houseCoordinators.map((coordinator) => ({ value: coordinator._id, label: coordinator.displayName || coordinator.username || 'House coordinator' }))} onChange={(coordinatorId) => void api.patch(`/houses/${house._id}/coordinator`, { coordinatorId }).then(async () => { const { data } = await api.get<HouseRecord[]>('/houses'); setHouses(data); }).catch((error: unknown) => notifyError('Could not assign house coordinator', error))} />
                <Button size="xs" variant="light" mt="md" onClick={() => void openHouseMembers(house)}>Assign students</Button>
              </Card>)}
            </SimpleGrid>
            {!houses.length && <Text c="dimmed" ta="center" py="xl">The four school houses will appear here.</Text>}
          </Card>
        </Tabs.Panel>
      </Tabs>

      <Modal opened={activeHouse !== null} onClose={() => setActiveHouse(null)} title={activeHouse ? `Manage ${activeHouse.name}` : 'House members'} centered>
        <Stack>
          <Text size="sm" c="dimmed">Choose active students for this house. A student can belong to one house at a time.</Text>
          <MultiSelect
            label="House members"
            placeholder={houseModalLoading ? 'Loading students…' : 'Search by name or admission number'}
            searchable
            clearable
            data={houseStudentOptions.map((student) => {
              const classRef = student.currentClassId;
              const classLabel = classRef && typeof classRef !== 'string' ? ` · ${classRef.className || ''} ${classRef.section || ''}` : '';
              return { value: student._id, label: `${student.firstName} ${student.middleName ? `${student.middleName} ` : ''}${student.lastName} · ${student.admissionNumber}${classLabel}` };
            })}
            value={houseStudentIds}
            onChange={setHouseStudentIds}
            disabled={houseModalLoading}
            nothingFoundMessage="No active students found"
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setActiveHouse(null)}>Cancel</Button>
            <Button loading={savingHouseMembers} disabled={houseModalLoading} onClick={() => void saveHouseMembers()}>Save members</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={subjectModalOpen} onClose={() => setSubjectModalOpen(false)} title={editingSubject ? 'Edit subject' : 'Add subject'} centered>
        <Stack>
          <TextInput label="Subject name" required value={subjectForm.name} onChange={(event) => setSubjectForm({ ...subjectForm, name: event.currentTarget.value })} />
          <TextInput label="Subject code" required value={subjectForm.code} onChange={(event) => setSubjectForm({ ...subjectForm, code: event.currentTarget.value.toUpperCase() })} />
          <Select
            label="Subject type"
            value={subjectForm.subjectType}
            onChange={(value) => value && setSubjectForm({ ...subjectForm, subjectType: value as SubjectType })}
            data={[{ value: 'compulsory', label: 'Compulsory' }, { value: 'optional', label: 'Optional' }]}
          />
          <MultiSelect
            label="Sections offering this subject"
            data={subjectSections.map((schoolClass) => ({ value: schoolClass._id, label: `${schoolClass.className} · ${schoolClass.section}` }))}
            value={subjectForm.classIds}
            onChange={(classIds) => setSubjectForm({ ...subjectForm, classIds })}
            searchable
            required
          />
          <Textarea label="Description" value={subjectForm.description} onChange={(event) => setSubjectForm({ ...subjectForm, description: event.currentTarget.value })} />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setSubjectModalOpen(false)}>Cancel</Button>
            <Button onClick={() => void saveSubject()} disabled={!subjectForm.name.trim() || !subjectForm.code.trim() || !subjectForm.classIds.length}>
              {editingSubject ? 'Save subject' : 'Add subject'}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={bookModalOpen} onClose={() => setBookModalOpen(false)} title={editingBook ? 'Edit book' : 'Add book'} centered>
        <Stack>
          <TextInput label="Book title" required value={bookForm.title} onChange={(event) => setBookForm({ ...bookForm, title: event.currentTarget.value })} />
          <Select
            label="Subject"
            required
            value={bookForm.subjectId || null}
            onChange={(subjectId) => setBookForm({ ...bookForm, subjectId: subjectId || '' })}
            data={subjects.map((subject) => ({ value: subject._id, label: `${subject.name} · ${subject.code}` }))}
            searchable
          />
          <MultiSelect
            label="Class sections"
            data={subjectSections.map((schoolClass) => ({ value: schoolClass._id, label: `${schoolClass.className} · ${schoolClass.section}` }))}
            value={bookForm.classIds}
            onChange={(classIds) => setBookForm({ ...bookForm, classIds })}
            searchable
            required
          />
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput label="Author" value={bookForm.author} onChange={(event) => setBookForm({ ...bookForm, author: event.currentTarget.value })} />
            <TextInput label="Publisher" value={bookForm.publisher} onChange={(event) => setBookForm({ ...bookForm, publisher: event.currentTarget.value })} />
            <TextInput label="Edition" value={bookForm.edition} onChange={(event) => setBookForm({ ...bookForm, edition: event.currentTarget.value })} />
            <NumberInput label="Publication year" min={1000} max={9999} value={bookForm.publicationYear} onChange={(value) => setBookForm({ ...bookForm, publicationYear: typeof value === 'number' ? value : '' })} />
            <TextInput label="ISBN (optional)" value={bookForm.isbn} onChange={(event) => setBookForm({ ...bookForm, isbn: event.currentTarget.value })} />
            <Select
              label="Book designation"
              value={bookForm.designation}
              onChange={(value) => value && setBookForm({ ...bookForm, designation: value as BookDesignation })}
              data={[{ value: 'compulsory', label: 'Compulsory' }, { value: 'supplementary', label: 'Supplementary' }]}
            />
          </SimpleGrid>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setBookModalOpen(false)}>Cancel</Button>
            <Button onClick={() => void saveBook()} disabled={!bookForm.title.trim() || !bookForm.subjectId || !bookForm.classIds.length}>
              {editingBook ? 'Save book' : 'Add book'}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={teacherModalOpen} onClose={() => setTeacherModalOpen(false)} title="Create teacher profile" centered>
        <Stack>
          <Select
            label="Teacher account"
            required
            searchable
            value={teacherForm.userId || null}
            onChange={(userId) => setTeacherForm({ ...teacherForm, userId: userId || '' })}
            data={teacherAccounts.map((account) => ({
              value: account.userId,
              label: account.displayName || account.username || account.email || 'Teacher',
            }))}
          />
          <TextInput label="Employee ID" required value={teacherForm.employeeId} onChange={(event) => setTeacherForm({ ...teacherForm, employeeId: event.currentTarget.value.toUpperCase() })} />
          <TextInput label="Qualification" value={teacherForm.qualification} onChange={(event) => setTeacherForm({ ...teacherForm, qualification: event.currentTarget.value })} />
          <Select
            label="Gender"
            clearable
            value={teacherForm.gender || null}
            onChange={(gender) => setTeacherForm({ ...teacherForm, gender: gender || '' })}
            data={[
              { value: 'female', label: 'Female' },
              { value: 'male', label: 'Male' },
              { value: 'other', label: 'Other' },
            ]}
          />
          <TextInput label="Birthplace" value={teacherForm.birthplace} onChange={(event) => setTeacherForm({ ...teacherForm, birthplace: event.currentTarget.value })} />
          <TextInput label="Permanent address" value={teacherForm.permanentAddress} onChange={(event) => setTeacherForm({ ...teacherForm, permanentAddress: event.currentTarget.value })} />
          <TextInput
            label="Date of birth (English / AD)"
            type="date"
            value={teacherForm.dateOfBirth}
            onChange={(event) => setTeacherForm({ ...teacherForm, dateOfBirth: event.currentTarget.value })}
          />
          {teacherForm.dateOfBirth && (
            <Text size="sm" c="dimmed">
              Nepali / BS: {nepaliDateFromEnglish(teacherForm.dateOfBirth)}
            </Text>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setTeacherModalOpen(false)}>Cancel</Button>
            <Button onClick={() => void createTeacherProfile()} disabled={!teacherForm.userId || !teacherForm.employeeId.trim()}>Create profile</Button>
          </Group>
        </Stack>
      </Modal>

    </div>
  );
}
