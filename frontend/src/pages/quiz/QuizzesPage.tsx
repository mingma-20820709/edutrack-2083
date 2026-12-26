import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  Alert,
  Badge,
  Box,
  Divider,
  Button,
  Card,
  Checkbox,
  Grid,
  Group,
  Loader,
  Modal,
  MultiSelect,
  NumberInput,
  Paper,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import {
  IconArrowDown,
  IconArrowUp,
  IconArchive,
  IconCheck,
  IconChevronDown,
  IconPlayerPlay,
  IconPlus,
  IconTrash,
  IconTrophy,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../../lib/api';
import { NepaliDatePicker } from '../../components/NepaliDatePicker';
import { formatNepaliDate, toLocalDateInputValue } from '../../lib/calendarDates';
import { useAuth } from '../../lib/useAuth';
import type {
  House,
  PaginatedResponse,
  Question,
  Quiz,
  QuizQuestionSnapshot,
  QuizDeliveryMode,
  QuizParticipationMode,
  QuizProgrammeType,
  SchoolClass,
  Student,
} from '../../types';

type CurriculumRow = { _id: string; code: string; title: string; titleNe?: string; order: number; unitCode?: string; lessonCode?: string; source?: string; verificationStatus?: string };

type TeacherSlot = {
  classId: string;
  className: string;
  section: string;
  academicYearId: string;
  sessionType: string;
  subjectId: string;
  subjectName: string;
  periodId: string;
  periodNumber: number;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
};

type EventItem = {
  _id: string;
  name: string;
  type: string;
  status: string;
  participationMode?: QuizParticipationMode;
  scope?: string;
  competitionCategories?: string[];
  competitionCategory?: string;
  rounds?: Array<{ name: string; format?: string; questionFormat?: string; answerMode?: string; questionCategoryMode?: string; questionCategories?: string[]; questionTopics?: string[]; questionCount?: number; timeLimitSeconds?: number }>;
};
type StaffUser = { _id: string; displayName?: string; username?: string; role: string };
type RoundTemplate = { _id: string; code: string; name: string; nameNe?: string; description?: string; descriptionNe?: string; instructions?: string; instructionsNe?: string; rules?: string[]; rulesNe?: string[]; format?: string; questionFormat?: string; answerMode?: string; timeLimitSeconds?: number; questionCount?: number; correctPoints?: number; passPoints?: number; category?: string };
type RoundDraft = { templateCode: string; name: string; rules: string[]; format: string; questionFormat: RoundQuestionFormat; answerMode: RoundAnswerMode; questionCount: number; timeLimitSeconds: number; correctPoints: number; passPoints: number };
type RoundQuestionFormat = 'mixed' | 'mcq' | 'single_choice' | 'true_false' | 'fill_blank' | 'short_answer' | 'written' | 'matching' | 'multiple_select' | 'numerical' | 'image' | 'audio' | 'video' | 'puzzle';
type RoundAnswerMode = 'direct' | 'direct_answer' | 'mcq_selection' | 'oral_direct' | 'written' | 'buzzer' | 'early_buzzer' | 'written_submission' | 'simultaneous' | 'rapid_fire' | 'relay' | 'captain_only' | 'team_consensus' | 'audience_vote';
type ManagedQuizRound = { _id: string; order: number; name: string; status: string; format: string; questionFormat?: RoundQuestionFormat; answerMode?: RoundAnswerMode; templateCode?: string; templateRules?: string[]; questionCount: number; qualificationMarks?: number; timeLimitSeconds: number; correctPoints: number; wrongPenalty?: number; negativeMarkingEnabled?: boolean; timeBonusPoints?: number; allowSteal?: boolean; allowPass: boolean; passPoints: number; maxPassesPerQuestion?: number; allowAudienceFallback?: boolean; audienceAnswerSeconds?: number; audiencePoints?: number; rotationType: 'unidirectional' | 'bidirectional'; questionQuizId?: string | { _id: string; title?: string }; questionIds?: string[]; reserveQuestionIds?: string[] };
type IndependentGkQuestion = {
  _id: string; text: string; textNepali?: string; type: string; difficulty: string;
  categoryId?: { name?: string } | string; status: string;
  options?: Array<{ text: string; textNepali?: string; isCorrect?: boolean }>;
  correctAnswer?: string; correctAnswerNepali?: string;
  explanation?: string; explanationNepali?: string;
  marks?: number; negativeMarks?: number; timeLimitSeconds?: number;
  mediaUrl?: string; mediaType?: 'image' | 'audio' | 'video';
};
type QuestionSource = 'academic_bank' | 'shared_academic' | 'independent_gk';
type QuestionPageState = { page: number; total: number; totalPages: number };
type QuestionPageMap = Record<QuestionSource, QuestionPageState>;

type SharedAcademicQuestion = {
  _id: string; text: string; textNepali?: string; type: string; difficulty: string;
  subject: string; classLevel: string; topic?: string; category?: string; status: 'approved';
  options?: Array<{ text: string; textNepali?: string; isCorrect?: boolean }>;
  correctAnswer?: string; correctAnswerNepali?: string;
  explanation?: string; explanationNepali?: string;
  marks?: number; negativeMarks?: number; timeLimitSeconds?: number;
  mediaUrl?: string; mediaType?: 'image' | 'audio' | 'video';
};

const roundFormatOptions = [
  'standard_qa', 'direct_answer', 'mcq', 'written', 'true_false', 'fill_blank',
  'one_word', 'matching', 'buzzer', 'rapid_fire', 'fastest_finger', 'picture',
  'audio', 'video', 'riddle', 'sequence', 'logical_reasoning', 'sudden_death',
].map((value) => ({ value, label: value.replaceAll('_', ' ').replace(/\\b\\w/g, (letter) => letter.toUpperCase()) }));

const programmeLabels: Record<QuizProgrammeType, string> = {
  subject_classroom: 'Subject-wise classroom quiz',
  class_house: 'Class / House quiz',
  competition_event: 'Competition event quiz',
};

const statusColors: Record<string, string> = {
  draft: 'gray',
  scheduled: 'indigo',
  live: 'green',
  paused: 'yellow',
  completed: 'teal',
  cancelled: 'red',
};

function recommendedTeacherSlotIndex(slots: TeacherSlot[]): number | null {
  if (!slots.length) return null;
  const now = new Date();
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const today = days[now.getDay()];
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const indexed = slots.map((slot, index) => ({ slot, index }));
  const todaySlots = indexed.filter(({ slot }) => slot.dayOfWeek.toLowerCase() === today)
    .sort((a, b) => a.slot.periodNumber - b.slot.periodNumber);
  const active = todaySlots.find(({ slot }) => minutes(slot.startTime) <= nowMinutes && nowMinutes < minutes(slot.endTime));
  if (active) return active.index;
  const nextToday = todaySlots.find(({ slot }) => minutes(slot.startTime) > nowMinutes);
  if (nextToday) return nextToday.index;
  for (let offset = 1; offset <= 7; offset += 1) {
    const day = days[(now.getDay() + offset) % 7];
    const next = indexed.filter(({ slot }) => slot.dayOfWeek.toLowerCase() === day)
      .sort((a, b) => a.slot.periodNumber - b.slot.periodNumber)[0];
    if (next) return next.index;
  }
  return indexed[0].index;
}

function errMsg(err: unknown) {
  if (!axios.isAxiosError(err)) return 'Something went wrong';
  const msg = err.response?.data?.message;
  return Array.isArray(msg) ? msg.join(', ') : typeof msg === 'string' ? msg : err.message;
}

export function QuizzesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialEventId = searchParams.get('eventId') || '';

  const isStaff = !['student', 'parent'].includes(user?.role || '');
  const isAcademicStaff = ['admin', 'academic_coordinator', 'academic_head', 'principal', 'exam_coordinator'].includes(
    user?.role || '',
  );

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [programmeFilter, setProgrammeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const [opened, setOpened] = useState(false);
  const [saving, setSaving] = useState(false);
  const [participantQuiz, setParticipantQuiz] = useState<Quiz | null>(null);
  const [selectionQuiz, setSelectionQuiz] = useState<Quiz | null>(null);
  const [selectionRoster, setSelectionRoster] = useState<Array<{ studentId: string; admissionNumber: string; name: string; rollNumber: number | null; className: string; section: string; houseName: string; marks: number; attemptStatus: string; rank: number }>>([]);
  const [selectionLoading, setSelectionLoading] = useState(false);
  const [pinQuiz, setPinQuiz] = useState<Quiz | null>(null);
  const [generatedPin, setGeneratedPin] = useState('');
  const [pinGenerating, setPinGenerating] = useState(false);
  const [questionQuiz, setQuestionQuiz] = useState<Quiz | null>(null);
  const [questionSelectionIds, setQuestionSelectionIds] = useState<string[]>([]);
  const [managerQuestionSearch, setManagerQuestionSearch] = useState('');
  const [managerSearching, setManagerSearching] = useState(false);
  const [managerLoadingMore, setManagerLoadingMore] = useState(false);
  const [participantStudentIds, setParticipantStudentIds] = useState<string[]>([]);
  const [participantDayFilter, setParticipantDayFilter] = useState<string | null>(null);
  const [participantPeriodFilter, setParticipantPeriodFilter] = useState<string | null>(null);
  const [participantHouseIds, setParticipantHouseIds] = useState<string[]>([]);
  const [participantTeamName, setParticipantTeamName] = useState('');
  const [roundProgramme, setRoundProgramme] = useState<Quiz | null>(null);
  const [programmeRounds, setProgrammeRounds] = useState<ManagedQuizRound[]>([]);
  const [roundTemplates, setRoundTemplates] = useState<RoundTemplate[]>([]);
  const [selectedRoundTemplateCode, setSelectedRoundTemplateCode] = useState<string | null>(null);
  const [newRoundRulesText, setNewRoundRulesText] = useState('');
  const [roundDrafts, setRoundDrafts] = useState<Record<number, RoundDraft>>({});
  const [saveRoundDefaultsGlobally, setSaveRoundDefaultsGlobally] = useState(false);
  const [roundModalOpened, setRoundModalOpened] = useState(false);
  const [roundSaving, setRoundSaving] = useState(false);
  const [editingRoundId, setEditingRoundId] = useState<string | null>(null);
  const [newRoundName, setNewRoundName] = useState('');
  const [newRoundFormat, setNewRoundFormat] = useState('standard_qa');
  const [newRoundQuestionFormat, setNewRoundQuestionFormat] = useState<RoundQuestionFormat>('mixed');
  const [newRoundAnswerMode, setNewRoundAnswerMode] = useState<RoundAnswerMode>('direct');
  const [newRoundQuestionCount, setNewRoundQuestionCount] = useState(10);
  const [newRoundQualificationMarks, setNewRoundQualificationMarks] = useState(0);
  const [newRoundTimeLimit, setNewRoundTimeLimit] = useState(30);
  const [newRoundCorrectPoints, setNewRoundCorrectPoints] = useState(10);
  const [newRoundWrongPenalty, setNewRoundWrongPenalty] = useState(0);
  const [newRoundNegativeMarking, setNewRoundNegativeMarking] = useState(false);
  const [newRoundTimeBonus, setNewRoundTimeBonus] = useState(0);
  const [newRoundAllowSteal, setNewRoundAllowSteal] = useState(false);
  const [newRoundAllowPass, setNewRoundAllowPass] = useState(false);
  const [newRoundPassPoints, setNewRoundPassPoints] = useState(5);
  const [newRoundMaxPasses, setNewRoundMaxPasses] = useState(0);
  const [newRoundRotation, setNewRoundRotation] = useState<'unidirectional' | 'bidirectional'>('unidirectional');
  const [newRoundQuestionQuizId, setNewRoundQuestionQuizId] = useState<string | null>(null);
  const [newRoundQuestionIds, setNewRoundQuestionIds] = useState<string[]>([]);
  const [roundQuestionOptions, setRoundQuestionOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [roundQuestionLoading, setRoundQuestionLoading] = useState(false);


  // Reference data for modal
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [houses, setHouses] = useState<House[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bankQuestions, setBankQuestions] = useState<Question[]>([]);
  const [gkQuestions, setGkQuestions] = useState<IndependentGkQuestion[]>([]);
  const [sharedQuestions, setSharedQuestions] = useState<SharedAcademicQuestion[]>([]);
  const [questionPages, setQuestionPages] = useState<QuestionPageMap>({
    academic_bank: { page: 1, total: 0, totalPages: 1 },
    shared_academic: { page: 1, total: 0, totalPages: 1 },
    independent_gk: { page: 1, total: 0, totalPages: 1 },
  });
  const [loadingMoreQuestions, setLoadingMoreQuestions] = useState(false);
  const [searchingQuestions, setSearchingQuestions] = useState(false);
  const [previewSharedQuestion, setPreviewSharedQuestion] = useState<SharedAcademicQuestion | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [teacherSlots, setTeacherSlots] = useState<TeacherSlot[]>([]);
  const [curriculum, setCurriculum] = useState<{ units: CurriculumRow[]; lessons: CurriculumRow[]; topics: CurriculumRow[] }>({ units: [], lessons: [], topics: [] });
  const [loadingSubjectTopics, setLoadingSubjectTopics] = useState(false);
  const [teacherAcademicYearName, setTeacherAcademicYearName] = useState('');
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [programmeType, setProgrammeType] = useState<QuizProgrammeType>(
    initialEventId ? 'competition_event' : user?.role === 'teacher' ? 'subject_classroom' : 'class_house',
  );
  const [participationMode, setParticipationMode] = useState<QuizParticipationMode>('individual');
  const [noOfRounds, setNoOfRounds] = useState(1);
  const [participantCount, setParticipantCount] = useState(30);
  const [groupCount, setGroupCount] = useState(4);
  const [membersPerGroup, setMembersPerGroup] = useState(8);
  const [category, setCategory] = useState('');
  const [topicsText, setTopicsText] = useState<string[]>([]);
  const [selectedCurriculumUnits, setSelectedCurriculumUnits] = useState<string[]>([]);
  const [selectedCurriculumLessons, setSelectedCurriculumLessons] = useState<string[]>([]);
  const [datePickerTarget, setDatePickerTarget] = useState<'selection' | 'final' | null>(null);
  const [openUnitCodes, setOpenUnitCodes] = useState<string[]>([]);
  const [openLessonCodes, setOpenLessonCodes] = useState<string[]>([]);
  const [audienceAnswerSeconds, setAudienceAnswerSeconds] = useState(20);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | 'mixed'>('mixed');
  const [regularQuestionSeconds, setRegularQuestionSeconds] = useState(30);
  const [passQuestionSeconds, setPassQuestionSeconds] = useState(20);
  const extraQuestionsPerRound = 2;
  const [quizPurpose, setQuizPurpose] = useState<'subject' | 'gk_growth'>('subject');
  const [questionSource, setQuestionSource] = useState<'academic_bank' | 'shared_academic' | 'independent_gk'>('academic_bank');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [addQuestionsNow, setAddQuestionsNow] = useState(false);
  const [subject, setSubject] = useState('');
  const [classId, setClassId] = useState<string | null>(null);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [eventId, setEventId] = useState<string | null>(initialEventId || null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [roundName, setRoundName] = useState('');
  const [houseIds, setHouseIds] = useState<string[]>([]);
  const [organizerIds, setOrganizerIds] = useState<string[]>([]);
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [perQuestionSeconds, setPerQuestionSeconds] = useState(30);
  const [passingMarks, setPassingMarks] = useState(0);
  const [correctPoints, setCorrectPoints] = useState(10);
  const [passPoints, setPassPoints] = useState(5);
  const [allowPass, setAllowPass] = useState(true);
  const [maxPassesPerQuestion, setMaxPassesPerQuestion] = useState(0);
  const [negativeMarkingEnabled, setNegativeMarkingEnabled] = useState(false);
  const [showLeaderboardLive, setShowLeaderboardLive] = useState(true);
  const [liveDeliveryMode, setLiveDeliveryMode] = useState<QuizDeliveryMode>('self_paced');
  const [scheduledAt, setScheduledAt] = useState<Date | string | null>(null);
  const [finalRoundSetup, setFinalRoundSetup] = useState<'direct_final' | 'selection_then_final'>('direct_final');
  const todayInputDate = toLocalDateInputValue(new Date());
  const [selectionDate, setSelectionDate] = useState<string>(todayInputDate);
  const [finalCompetitionDate, setFinalCompetitionDate] = useState<string>(todayInputDate);
  const [newRoundAudienceFallback, setNewRoundAudienceFallback] = useState(false);
  const [newRoundAudienceSeconds, setNewRoundAudienceSeconds] = useState(20);
  const [newRoundAudiencePoints, setNewRoundAudiencePoints] = useState(0);

  // Question selection mode: manual pick or auto-pick
  const [pickMode, setPickMode] = useState<'manual' | 'auto'>('manual');
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [questionSearch, setQuestionSearch] = useState('');
  const [autoCount, setAutoCount] = useState(10);
  const [autoDifficulty, setAutoDifficulty] = useState<string>('mixed');
  const [autoClassLevel, setAutoClassLevel] = useState('');
  const [academicTopicFilters, setAcademicTopicFilters] = useState<string[]>([]);
  const [sharedSubjectFilters, setSharedSubjectFilters] = useState<string[]>([]);
  const [sharedClassFilters, setSharedClassFilters] = useState<string[]>([]);
  const [sharedCategoryFilters, setSharedCategoryFilters] = useState<string[]>([]);
  const [sharedDifficultyFilters, setSharedDifficultyFilters] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<PaginatedResponse<Quiz>>('/quiz/quizzes', {
        params: {
          limit: 50,
          programmeType: programmeFilter !== 'all' ? programmeFilter : undefined,
          status: statusFilter || undefined,
          archived: showArchived,
          eventId: initialEventId || undefined,
        },
      });
      setQuizzes(data.data);
    } catch (error) {
      notifications.show({ title: 'Could not load quizzes', message: errMsg(error), color: 'red' });
    } finally {
      setLoading(false);
    }
  }, [programmeFilter, statusFilter, initialEventId, showArchived]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const loadModalRefs = async () => {
    if (!isStaff) return;
    try {
      const [classesRes, housesRes, eventsRes, questionsRes, sharedQuestionsRes, gkQuestionsRes, studentsRes] = await Promise.all([
        api.get<{ data: SchoolClass[] }>('/classes', { params: { page: 1, limit: 100, isActive: true } }).catch(() => ({ data: { data: [] } })),
        api.get<House[]>('/houses').catch(() => ({ data: [] })),
        api.get<EventItem[]>('/events').catch(() => ({ data: [] })),
        api.get<PaginatedResponse<Question>>('/quiz/questions', { params: { page: 1, limit: 100 } }).catch(() => ({ data: { data: [], pagination: { total: 0, page: 1, limit: 100, totalPages: 1, hasNextPage: false, hasPreviousPage: false } } })),
        api.get<PaginatedResponse<SharedAcademicQuestion>>('/quiz/questions/shared-library', { params: { page: 1, limit: 100 } }).catch(() => ({ data: { data: [], pagination: { total: 0, page: 1, limit: 100, totalPages: 1, hasNextPage: false, hasPreviousPage: false } } })),
        api.get<PaginatedResponse<IndependentGkQuestion>>('/gk/questions', { params: { page: 1, limit: 100, status: 'approved' } }).catch(() => ({ data: { data: [], pagination: { total: 0, page: 1, limit: 100, totalPages: 1, hasNextPage: false, hasPreviousPage: false } } })),
        api.get<PaginatedResponse<Student>>('/students', { params: { page: 1, limit: 100, status: 'active' } }).catch(() => ({
          data: {
            data: [],
            pagination: { total: 0, page: 1, limit: 100, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
          },
        })),
      ]);
      setClasses(classesRes.data.data);
      setHouses(housesRes.data);
      setEvents(eventsRes.data);
      if (initialEventId) {
        const linkedEvent = eventsRes.data.find((event) => event._id === initialEventId);
        if (linkedEvent?.participationMode) setParticipationMode(linkedEvent.participationMode as QuizParticipationMode);
      }
      setBankQuestions(questionsRes.data.data);
      setSharedQuestions(sharedQuestionsRes.data.data);
      setGkQuestions(gkQuestionsRes.data.data);
      setQuestionPages({
        academic_bank: { page: questionsRes.data.pagination.page, total: questionsRes.data.pagination.total, totalPages: Math.max(questionsRes.data.pagination.totalPages, 1) },
        shared_academic: { page: sharedQuestionsRes.data.pagination.page, total: sharedQuestionsRes.data.pagination.total, totalPages: Math.max(sharedQuestionsRes.data.pagination.totalPages, 1) },
        independent_gk: { page: gkQuestionsRes.data.pagination.page, total: gkQuestionsRes.data.pagination.total, totalPages: Math.max(gkQuestionsRes.data.pagination.totalPages, 1) },
      });
      const remainingStudentPages = studentsRes.data.pagination.totalPages > 1
        ? await Promise.all(Array.from(
            { length: studentsRes.data.pagination.totalPages - 1 },
            async (_, index) => {
              try {
                const response = await api.get<PaginatedResponse<Student>>('/students', {
                  params: { page: index + 2, limit: 100, status: 'active' },
                });
                return response.data.data;
              } catch {
                return [] as Student[];
              }
            },
          ))
        : [];
      setStudents([...studentsRes.data.data, ...remainingStudentPages.flat()]);

      if (isAcademicStaff) {
        api
          .get<{ data: StaffUser[] }>('/users', { params: { page: 1, limit: 100, isActive: true } })
          .then(({ data }) => setStaffUsers(data.data.filter((u) => !['student', 'parent'].includes(u.role))))
          .catch(() => {});
      }

      if (user?.role === 'teacher') {
        type TT = {
          currentAcademicYearId?: string | { _id: string };
          currentAcademicYearName?: string;
          schedules: Array<{
            classId: { _id: string; className: string; section: string } | string;
            academicYearId: { _id: string } | string;
            sessionType: string;
            entries: Array<{
              dayOfWeek: string;
              periodId: { _id: string; periodNumber: number; startTime: string; endTime: string } | string;
              subjectId: { _id: string; name: string } | string;
            }>;
          }>;
        };
        api
          .get<TT>('/academic-management/my-timetable')
          .then(({ data }) => {
            const currentYearId = typeof data.currentAcademicYearId === 'string'
              ? data.currentAcademicYearId
              : data.currentAcademicYearId?._id;
            setTeacherAcademicYearName(data.currentAcademicYearName || '');
            // Never mix historical timetable entries into the participant roster.
            // If the school has not marked an academic year as current, show no slots.
            const currentRegularSchedules = currentYearId
              ? data.schedules.filter((schedule) => {
                  const yearId = typeof schedule.academicYearId === 'string'
                    ? schedule.academicYearId
                    : schedule.academicYearId._id;
                  return schedule.sessionType === 'regular' && yearId === currentYearId;
                })
              : [];
            setTeacherSlots(
              currentRegularSchedules.flatMap((schedule) => {
                const cRef = schedule.classId;
                const yRef = schedule.academicYearId;
                if (typeof cRef === 'string' || typeof yRef === 'string') return [];
                return schedule.entries.flatMap((entry) => {
                  const pRef = entry.periodId;
                  const sRef = entry.subjectId;
                  if (typeof pRef === 'string' || typeof sRef === 'string') return [];
                  return [
                    {
                      classId: cRef._id,
                      className: cRef.className,
                      section: cRef.section,
                      academicYearId: yRef._id,
                      sessionType: schedule.sessionType,
                      subjectId: sRef._id,
                      subjectName: sRef.name,
                      periodId: pRef._id,
                      periodNumber: pRef.periodNumber,
                      dayOfWeek: entry.dayOfWeek,
                      startTime: pRef.startTime,
                      endTime: pRef.endTime,
                    },
                  ];
                });
              }),
            );
          })
          .catch(() => {});
      }
    } catch {
      // ignore individual ref errors
    }
  };

  const loadMoreQuestions = async () => {
    const current = questionPages[questionSource];
    if (loadingMoreQuestions || current.page >= current.totalPages) return;
    const nextPage = current.page + 1;
    setLoadingMoreQuestions(true);
    try {
      if (questionSource === 'academic_bank') {
        const response = await api.get<PaginatedResponse<Question>>('/quiz/questions', { params: { page: nextPage, limit: 100, search: questionSearch.trim() || undefined } });
        setBankQuestions((previous) => {
          const known = new Set(previous.map((item) => item._id));
          return [...previous, ...response.data.data.filter((item) => !known.has(item._id))];
        });
        setQuestionPages((previous) => ({ ...previous, academic_bank: { page: response.data.pagination.page, total: response.data.pagination.total, totalPages: Math.max(response.data.pagination.totalPages, 1) } }));
      } else if (questionSource === 'shared_academic') {
        const response = await api.get<PaginatedResponse<SharedAcademicQuestion>>('/quiz/questions/shared-library', { params: { page: nextPage, limit: 100, search: questionSearch.trim() || undefined } });
        setSharedQuestions((previous) => {
          const known = new Set(previous.map((item) => item._id));
          return [...previous, ...response.data.data.filter((item) => !known.has(item._id))];
        });
        setQuestionPages((previous) => ({ ...previous, shared_academic: { page: response.data.pagination.page, total: response.data.pagination.total, totalPages: Math.max(response.data.pagination.totalPages, 1) } }));
      } else {
        const response = await api.get<PaginatedResponse<IndependentGkQuestion>>('/gk/questions', { params: { page: nextPage, limit: 100, status: 'approved', search: questionSearch.trim() || undefined } });
        setGkQuestions((previous) => {
          const known = new Set(previous.map((item) => item._id));
          return [...previous, ...response.data.data.filter((item) => !known.has(item._id))];
        });
        setQuestionPages((previous) => ({ ...previous, independent_gk: { page: response.data.pagination.page, total: response.data.pagination.total, totalPages: Math.max(response.data.pagination.totalPages, 1) } }));
      }
    } catch (error) {
      notifications.show({ title: 'Could not load more questions', message: errMsg(error), color: 'red' });
    } finally {
      setLoadingMoreQuestions(false);
    }
  };

  useEffect(() => {
    const search = questionSearch.trim();
    if (!opened || !addQuestionsNow || pickMode !== 'manual' || !search) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearchingQuestions(true);
      try {
        if (questionSource === 'academic_bank') {
          const response = await api.get<PaginatedResponse<Question>>('/quiz/questions', { params: { page: 1, limit: 100, search } });
          if (cancelled) return;
          setBankQuestions((previous) => {
            const known = new Set(previous.map((item) => item._id));
            return [...previous, ...response.data.data.filter((item) => !known.has(item._id))];
          });
          setQuestionPages((previous) => ({ ...previous, academic_bank: { page: 1, total: response.data.pagination.total, totalPages: Math.max(response.data.pagination.totalPages, 1) } }));
        } else if (questionSource === 'shared_academic') {
          const response = await api.get<PaginatedResponse<SharedAcademicQuestion>>('/quiz/questions/shared-library', { params: { page: 1, limit: 100, search } });
          if (cancelled) return;
          setSharedQuestions((previous) => {
            const known = new Set(previous.map((item) => item._id));
            return [...previous, ...response.data.data.filter((item) => !known.has(item._id))];
          });
          setQuestionPages((previous) => ({ ...previous, shared_academic: { page: 1, total: response.data.pagination.total, totalPages: Math.max(response.data.pagination.totalPages, 1) } }));
        } else {
          const response = await api.get<PaginatedResponse<IndependentGkQuestion>>('/gk/questions', { params: { page: 1, limit: 100, status: 'approved', search } });
          if (cancelled) return;
          setGkQuestions((previous) => {
            const known = new Set(previous.map((item) => item._id));
            return [...previous, ...response.data.data.filter((item) => !known.has(item._id))];
          });
          setQuestionPages((previous) => ({ ...previous, independent_gk: { page: 1, total: response.data.pagination.total, totalPages: Math.max(response.data.pagination.totalPages, 1) } }));
        }
      } catch (error) {
        if (!cancelled) notifications.show({ title: 'Question search failed', message: errMsg(error), color: 'red' });
      } finally {
        if (!cancelled) setSearchingQuestions(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      setSearchingQuestions(false);
    };
  }, [questionSearch, questionSource, opened, addQuestionsNow, pickMode]);

  const openCreateModal = () => {
    setTitle('');
    setDescription('');
    setProgrammeType(initialEventId ? 'competition_event' : user?.role === 'teacher' ? 'subject_classroom' : 'class_house');
    setParticipationMode('individual');
    setNoOfRounds(1);
    setParticipantCount(30);
    setGroupCount(4);
    setMembersPerGroup(8);
    setCategory('');
    setTopicsText([]);
    setSelectedCurriculumUnits([]);
    setSelectedCurriculumLessons([]);
    setOpenUnitCodes([]);
    setOpenLessonCodes([]);
    setAudienceAnswerSeconds(20);
    setDifficulty('mixed');
    setRegularQuestionSeconds(30);
    setPassQuestionSeconds(20);
    setQuizPurpose('subject');
    setQuestionSource('academic_bank');
    setSelectedStudentIds([]);
    setAddQuestionsNow(false);
    setSubject('');
    setClassId(null);
    setSelectedSlotIdx(null);
    setSelectedDay(null);
    setEventId(initialEventId || null);
    setRoundName('');
    setHouseIds([]);
    setOrganizerIds([]);
    setAllowPass(true);
    setMaxPassesPerQuestion(0);
    setCorrectPoints(10);
    setPassPoints(5);
    setSelectedQuestionIds([]);
    setQuestionSearch('');
    setAcademicTopicFilters([]);
    setAutoClassLevel('');
    setScheduledAt(null);
    const today = toLocalDateInputValue(new Date());
    setFinalRoundSetup('direct_final');
    setSelectionDate(today);
    setFinalCompetitionDate(today);
    void loadModalRefs();
    setOpened(true);
  };

  useEffect(() => {
    if (!opened || user?.role !== 'teacher' || programmeType !== 'subject_classroom' || !teacherSlots.length) return;
    if (selectedSlotIdx === null) {
      const recommendedIndex = recommendedTeacherSlotIndex(teacherSlots);
      if (recommendedIndex !== null) {
        const slot = teacherSlots[recommendedIndex];
        setSelectedSlotIdx(String(recommendedIndex));
        setSelectedDay(slot.dayOfWeek);
        setSubject(slot.subjectName);
        setClassId(slot.classId);
      }
    }
  }, [opened, user?.role, programmeType, teacherSlots, selectedSlotIdx]);

  const activeTeacherSlot = selectedSlotIdx !== null ? teacherSlots[Number(selectedSlotIdx)] : undefined;

  useEffect(() => {
    if (!opened || user?.role !== 'teacher' || programmeType !== 'subject_classroom' || !activeTeacherSlot?.subjectId) {
      setCurriculum({ units: [], lessons: [], topics: [] });
      setTopicsText([]);
      setSelectedCurriculumUnits([]);
      setSelectedCurriculumLessons([]);
      setOpenLessonCodes([]);
      return;
    }
    let cancelled = false;
    setLoadingSubjectTopics(true);
    setCurriculum({ units: [], lessons: [], topics: [] });
    setTopicsText([]);
    setSelectedCurriculumUnits([]);
      setSelectedCurriculumLessons([]);
    setOpenLessonCodes([]);
    const subjectName = activeTeacherSlot.subjectName.toLowerCase();
    const subjectCode = subjectName.includes('science') ? 'SCI'
      : subjectName.includes('social') ? 'SOC'
      : subjectName.includes('english') ? 'ENG'
      : subjectName.includes('nepali') ? 'NEP'
      : subjectName.includes('computer') ? 'COMP'
      : subjectName.includes('optional') && subjectName.includes('math') ? 'OMATH'
      : subjectName.includes('math') ? 'MATH'
      : subjectName.includes('health') || subjectName.includes('physical') ? 'HPE'
      : '';
    api.get<{ units: CurriculumRow[]; lessons: CurriculumRow[]; topics: CurriculumRow[] }>('/curriculum/reference', {
      params: { classLevel: activeTeacherSlot.className.replace(/\D/g, ''), subjectCode },
    }).then(({ data }) => {
      if (!cancelled) setCurriculum({ units: data.units || [], lessons: data.lessons || [], topics: data.topics || [] });
    }).catch(() => {
      if (!cancelled) {
        setCurriculum({ units: [], lessons: [], topics: [] });
        notifications.show({
          title: 'Could not load subject topics',
          message: 'The unit, lesson and topic list for this timetable subject could not be loaded.',
          color: 'yellow',
        });
      }
    }).finally(() => {
      if (!cancelled) setLoadingSubjectTopics(false);
    });
    return () => { cancelled = true; };
  }, [opened, user?.role, programmeType, activeTeacherSlot?.subjectId, activeTeacherSlot?.classId]);

  const createQuiz = async () => {
    if (!title.trim()) return notifications.show({ title: 'Quiz title required', message: 'Enter a title for this quiz.', color: 'red' });
    if (participationMode === 'individual' && participantCount < 1) {
      return notifications.show({ title: 'Student count required', message: 'Enter the number of individual participants.', color: 'yellow' });
    }
    if (participationMode !== 'individual' && (groupCount < 1 || membersPerGroup < 1)) {
      return notifications.show({ title: 'Group setup required', message: 'Enter the number of groups/houses and members in each.', color: 'yellow' });
    }

    const slot = selectedSlotIdx !== null ? teacherSlots[Number(selectedSlotIdx)] : undefined;
    if (user?.role === 'teacher' && programmeType === 'subject_classroom' && !slot) {
      return notifications.show({
        title: 'Assigned period required',
        message: 'Select one of your published timetable periods.',
        color: 'yellow',
      });
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim() || undefined,
        programmeType,
        purpose: programmeType === 'subject_classroom' ? quizPurpose : 'subject',
        questionSource,
        participationMode,
        noOfRounds,
        participantCount: participationMode === 'individual' ? participantCount : 0,
        groupCount: participationMode === 'individual' ? 0 : groupCount,
        membersPerGroup: participationMode === 'individual' ? 0 : membersPerGroup,
        extraQuestionsPerRound,
        category: category.trim() || undefined,
        topics: (user?.role === 'teacher' && programmeType === 'subject_classroom'
          ? topicsText.map((id) => curriculum.topics.find((topic) => topic._id === id)?.title).filter((topic): topic is string => Boolean(topic))
          : topicsText).map((topic) => topic.trim()).filter(Boolean),
        difficulty,
        regularQuestionSeconds,
        passQuestionSeconds,
        audienceAnswerSeconds,
        selectionDate: finalRoundSetup === 'selection_then_final' ? selectionDate || undefined : undefined,
        finalCompetitionDate: finalCompetitionDate || undefined,
        subject: (slot?.subjectName || subject).trim() || undefined,
        classId: slot?.classId || classId || undefined,
        timetableSlot: slot || undefined,
        eventId: eventId || undefined,
        roundIndex: eventId ? roundIndex : undefined,
        roundName: roundName.trim() || undefined,
        houseIds: houseIds.length ? houseIds : undefined,
        organizerIds: organizerIds.length ? organizerIds : undefined,
        durationMinutes,
        perQuestionSeconds: regularQuestionSeconds,
        passingMarks,
        correctPoints,
        passPoints,
        allowPass,
        maxPassesPerQuestion: allowPass ? maxPassesPerQuestion : 0,
        negativeMarkingEnabled,
        showLeaderboardLive,
        liveDeliveryMode,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      };

      if (addQuestionsNow && pickMode === 'manual') {
        payload.questions = selectedQuestionIds.map((qId) => ({ questionId: qId }));
      } else if (addQuestionsNow && pickMode === 'auto') {
        if (questionSource === 'independent_gk') {
          payload.autoPickGk = { count: autoCount, difficulty: autoDifficulty };
        } else {
          payload.autoPick = {
            subject: ((slot?.subjectName || subject).trim() || undefined),
            classLevel: autoClassLevel.trim() || undefined,
            topics: academicTopicFilters.length ? academicTopicFilters : undefined,
            difficulty: autoDifficulty,
            count: autoCount,
            includeEventSpecific: Boolean(eventId),
            eventId: eventId || undefined,
          };
        }
      }

      await api.post('/quiz/quizzes', payload);
      notifications.show({ title: 'Quiz created', message: 'Your quiz is ready.', color: 'green' });
      setOpened(false);
      await load();
    } catch (error) {
      notifications.show({ title: 'Could not create quiz', message: errMsg(error), color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const openParticipants = (quiz: Quiz) => {
    const linkedEvent = (quiz as Quiz & { eventId?: string | { _id: string } }).eventId;
    const linkedEventId = typeof linkedEvent === 'string' ? linkedEvent : linkedEvent?._id;
    if (linkedEventId) {
      // Competition recommendations, shortlist approval and house/group assignment
      // belong to the Events roster, not the quiz's classroom candidate picker.
      navigate(`/events?eventId=${encodeURIComponent(linkedEventId)}`);
      return;
    }
    setParticipantQuiz(quiz);
    const savedCandidates = (quiz as Quiz & { candidateStudentIds?: Array<string | { _id: string }> }).candidateStudentIds || [];
    setParticipantStudentIds(savedCandidates.map((student) => typeof student === 'string' ? student : student._id));
    setParticipantDayFilter(null);
    setParticipantPeriodFilter(null);
    setParticipantTeamName('');
    setParticipantHouseIds((quiz.houseIds ?? []).map((item) => typeof item === 'string' ? item : item._id));
    void loadModalRefs();
  };

  const openSelectionRoster = async (quiz: Quiz) => {
    setSelectionQuiz(quiz); setSelectionRoster([]); setSelectionLoading(true);
    try { const { data } = await api.get<{ rows: typeof selectionRoster }>(`/quiz/quizzes/${quiz._id}/selection-roster`); setSelectionRoster(data.rows ?? []); }
    catch (error) { notifications.show({ title: 'Could not load selection roster', message: errMsg(error), color: 'red' }); }
    finally { setSelectionLoading(false); }
  };

  const generateSelectionPin = async (quiz: Quiz) => {
    setPinQuiz(quiz);
    setGeneratedPin('');
    setPinGenerating(true);
    try {
      const { data } = await api.post<{ pin: string }>(`/quiz/quizzes/${quiz._id}/access-pin`);
      setGeneratedPin(data.pin);
      notifications.show({ title: 'Selection PIN generated', message: 'Share this one-time PIN with eligible students. Generate a new PIN to replace it.', color: 'green' });
    } catch (error) {
      setPinQuiz(null);
      notifications.show({ title: 'Could not generate PIN', message: errMsg(error), color: 'red' });
    } finally {
      setPinGenerating(false);
    }
  };

  useEffect(() => {
    if (!selectionQuiz?._id) return;
    const refreshRoster = () => {
      void api.get<{ rows: typeof selectionRoster }>(`/quiz/quizzes/${selectionQuiz._id}/selection-roster`)
        .then(({ data }) => setSelectionRoster(data.rows ?? []))
        .catch(() => {});
    };
    const interval = window.setInterval(refreshRoster, 5_000);
    return () => window.clearInterval(interval);
  }, [selectionQuiz?._id]);

  const openQuestionManager = (quiz: Quiz) => {
    setQuestionQuiz(quiz);
    setQuestionSelectionIds((quiz.questions ?? []).map((question) => question.questionId));
    void loadModalRefs();
  };

  const loadRoundQuestionOptions = async (sourceQuizId?: string | null) => {
    setRoundQuestionLoading(true);
    try {
      const source = sourceQuizId
        ? (await api.get<Quiz>(`/quiz/quizzes/${sourceQuizId}`)).data
        : roundProgramme;
      setRoundQuestionOptions((source?.questions ?? []).map((question) => ({
        value: question.questionId,
        label: `Q${question.order}. ${question.text.slice(0, 110)}`,
      })));
    } catch (error) {
      setRoundQuestionOptions([]);
      notifications.show({ title: 'Could not load round questions', message: errMsg(error), color: 'red' });
    } finally {
      setRoundQuestionLoading(false);
    }
  };

  const openProgrammeRounds = async (quiz: Quiz) => {
    setRoundProgramme(quiz);
    setNewRoundName('');
    setEditingRoundId(null);
    setNewRoundQuestionQuizId(null);
    setNewRoundQuestionIds([]);
    setRoundQuestionOptions([]);
    setSelectedRoundTemplateCode(null);
    setRoundDrafts({});
    setSaveRoundDefaultsGlobally(false);
    setRoundModalOpened(true);
    try {
      const [programmeResponse, roundsResponse, libraryResponse] = await Promise.all([
        api.get<Quiz & { audienceAnswerSeconds?: number }>(`/quiz/quizzes/${quiz._id}`),
        api.get<ManagedQuizRound[]>(`/quiz/quizzes/${quiz._id}/rounds`),
        api.get<{ templates: RoundTemplate[] }>('/quiz/round-library'),
      ]);
      setRoundProgramme(programmeResponse.data);
      setNewRoundAudienceSeconds(programmeResponse.data.audienceAnswerSeconds ?? 20);
      setRoundQuestionOptions((programmeResponse.data.questions ?? []).map((question) => ({
        value: question.questionId,
        label: `Q${question.order}. ${question.text.slice(0, 110)}`,
      })));
      setProgrammeRounds(roundsResponse.data);
      setRoundTemplates(libraryResponse.data.templates ?? []);
    } catch (error) {
      setProgrammeRounds([]);
      notifications.show({ title: 'Could not load rounds', message: errMsg(error), color: 'red' });
    }
  };

  const autoSelectRoundQuestions = async (round: ManagedQuizRound) => {
    if (!roundProgramme) return;
    setRoundSaving(true);
    try {
      const { data } = await api.post<{
        roundId: string;
        mainQuestionCount: number;
        reserveQuestionCount: number;
        questionIds: string[];
        reserveQuestionIds: string[];
      }>(`/quiz/quizzes/${roundProgramme._id}/rounds/${round._id}/auto-select-questions`);
      setProgrammeRounds((current) => current.map((item) => item._id === round._id
        ? { ...item, questionIds: data.questionIds, reserveQuestionIds: data.reserveQuestionIds }
        : item));
      notifications.show({
        title: 'Round questions selected',
        message: `${data.mainQuestionCount} main questions and ${data.reserveQuestionCount} reserve questions selected.`,
        color: 'green',
      });
    } catch (error) {
      notifications.show({ title: 'Automatic selection failed', message: errMsg(error), color: 'red' });
    } finally {
      setRoundSaving(false);
    }
  };

  const updateRoundDraft = (slot: number, patch: Partial<RoundDraft>) => {
    setRoundDrafts((current) => ({ ...current, [slot]: { ...current[slot], ...patch } as RoundDraft }));
  };

  const chooseRoundTemplate = (slot: number, code: string | null) => {
    if (!code) {
      setRoundDrafts((current) => { const next = { ...current }; delete next[slot]; return next; });
      return;
    }
    const template = roundTemplates.find((item) => item.code === code);
    if (!template) return;
    setRoundDrafts((current) => ({
      ...current,
      [slot]: {
        templateCode: template.code,
        name: template.name,
        rules: [...(template.rules ?? [])],
        format: template.format || 'standard_qa',
        questionFormat: (template.questionFormat as RoundQuestionFormat) || 'mixed',
        answerMode: (template.answerMode as RoundAnswerMode) || 'direct',
        questionCount: template.questionCount ?? 10,
        timeLimitSeconds: template.timeLimitSeconds ?? 30,
        correctPoints: template.correctPoints ?? 10,
        passPoints: template.passPoints ?? 5,
      },
    }));
  };

  const saveAllRoundDrafts = async () => {
    if (!roundProgramme) return;
    const slots = Object.entries(roundDrafts).sort(([a], [b]) => Number(a) - Number(b));
    const expected = Math.max(1, roundProgramme.noOfRounds ?? 1) - programmeRounds.length;
    const expectedSlots = Array.from({ length: expected }, (_, index) => String(programmeRounds.length + index + 1));
    if (slots.length !== expected || expectedSlots.some((slot) => !roundDrafts[Number(slot)])) {
      notifications.show({ title: 'Complete every round', message: `Choose a round type for all ${expected} remaining slot(s) before saving.`, color: 'yellow' });
      return;
    }
    setRoundSaving(true);
    try {
      const created: ManagedQuizRound[] = [];
      for (const [slotKey, draft] of slots) {
        const { data } = await api.post<ManagedQuizRound>(`/quiz/quizzes/${roundProgramme._id}/rounds`, {
          name: draft.name,
          templateCode: draft.templateCode,
          templateRules: draft.rules,
          format: draft.format,
          questionFormat: draft.questionFormat,
          answerMode: draft.answerMode,
          questionCount: draft.questionCount,
          qualificationMarks: 0,
          timeLimitSeconds: draft.timeLimitSeconds,
          correctPoints: draft.correctPoints,
          wrongPenalty: 0,
          negativeMarkingEnabled: false,
          timeBonusPoints: 0,
          allowSteal: false,
          allowPass: false,
          passPoints: draft.passPoints,
          maxPassesPerQuestion: 0,
          allowAudienceFallback: false,
          audienceAnswerSeconds: roundProgramme.audienceAnswerSeconds ?? 20,
          audiencePoints: 0,
          rotationType: 'unidirectional',
          questionIds: [],
        });
        created.push(data);
        setRoundDrafts((current) => { const next = { ...current }; delete next[Number(slotKey)]; return next; });
        if (saveRoundDefaultsGlobally) {
          await api.patch(`/quiz/round-library/${encodeURIComponent(draft.templateCode)}`, {
            name: draft.name,
            rules: draft.rules,
            format: draft.format,
            questionFormat: draft.questionFormat,
            answerMode: draft.answerMode,
            questionCount: draft.questionCount,
            timeLimitSeconds: draft.timeLimitSeconds,
            correctPoints: draft.correctPoints,
            passPoints: draft.passPoints,
          });
        }
      }
      setProgrammeRounds((current) => [...current, ...created].sort((a, b) => a.order - b.order));
      setRoundDrafts({});
      setSaveRoundDefaultsGlobally(false);
      notifications.show({ title: 'All rounds saved', message: `${created.length} round(s) have been configured.${saveRoundDefaultsGlobally ? ' Shared defaults updated for future competitions.' : ''}`, color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Some rounds could not be saved', message: errMsg(error), color: 'red' });
      const { data } = await api.get<ManagedQuizRound[]>(`/quiz/quizzes/${roundProgramme._id}/rounds`);
      setProgrammeRounds(data);
    } finally {
      setRoundSaving(false);
    }
  };

  const applyRoundTemplate = (code: string | null) => {
    setSelectedRoundTemplateCode(code);
    const template = roundTemplates.find((item) => item.code === code);
    if (!template) return;
    setNewRoundName(template.name);
    setNewRoundRulesText((template.rules ?? []).join('\n'));
    setNewRoundFormat(template.format || 'standard_qa');
    setNewRoundQuestionFormat((template.questionFormat as RoundQuestionFormat) || 'mixed');
    setNewRoundAnswerMode((template.answerMode as RoundAnswerMode) || 'direct');
    setNewRoundQuestionCount(template.questionCount ?? 10);
    setNewRoundTimeLimit(template.timeLimitSeconds ?? 30);
    setNewRoundCorrectPoints(template.correctPoints ?? 10);
    setNewRoundPassPoints(template.passPoints ?? 5);
  };

  const createProgrammeRound = async () => {
    if (!roundProgramme || !newRoundName.trim()) {
      notifications.show({ title: 'Round name required', message: 'Enter a name for this round.', color: 'yellow' });
      return;
    }
    setRoundSaving(true);
    try {
      const payload = {
        name: newRoundName.trim(),
        ...(selectedRoundTemplateCode ? { templateCode: selectedRoundTemplateCode } : {}),
        templateRules: newRoundRulesText.split('\n').map((rule) => rule.trim()).filter(Boolean),
        format: newRoundFormat,
        questionFormat: newRoundQuestionFormat,
        answerMode: newRoundAnswerMode,
        questionCount: newRoundQuestionCount,
        qualificationMarks: newRoundQualificationMarks,
        timeLimitSeconds: newRoundTimeLimit,
        correctPoints: newRoundCorrectPoints,
        wrongPenalty: newRoundNegativeMarking ? newRoundWrongPenalty : 0,
        negativeMarkingEnabled: newRoundNegativeMarking,
        timeBonusPoints: newRoundTimeBonus,
        allowSteal: newRoundAllowPass && newRoundAllowSteal,
        allowPass: newRoundAllowPass,
        passPoints: newRoundPassPoints,
        maxPassesPerQuestion: newRoundMaxPasses,
        allowAudienceFallback: newRoundAllowPass && newRoundAudienceFallback,
        audienceAnswerSeconds: newRoundAudienceSeconds,
        audiencePoints: newRoundAudiencePoints,
        rotationType: newRoundRotation,
        ...(editingRoundId ? { questionQuizId: newRoundQuestionQuizId } : newRoundQuestionQuizId ? { questionQuizId: newRoundQuestionQuizId } : {}),
        questionIds: newRoundQuestionIds,
      };
      if (editingRoundId) {
        const { data } = await api.patch<ManagedQuizRound>(
          `/quiz/quizzes/${roundProgramme._id}/rounds/${editingRoundId}`,
          payload,
        );
        setProgrammeRounds((current) => current.map((round) => round._id === data._id ? data : round));
        if (saveRoundDefaultsGlobally && selectedRoundTemplateCode) {
          const { data: updatedTemplate } = await api.patch<RoundTemplate>(`/quiz/round-library/${encodeURIComponent(selectedRoundTemplateCode)}`, {
            name: newRoundName.trim(),
            rules: newRoundRulesText.split('\\n').map((rule) => rule.trim()).filter(Boolean),
            format: newRoundFormat,
            questionFormat: newRoundQuestionFormat,
            answerMode: newRoundAnswerMode,
            questionCount: newRoundQuestionCount,
            timeLimitSeconds: newRoundTimeLimit,
            correctPoints: newRoundCorrectPoints,
            passPoints: newRoundPassPoints,
          });
          setRoundTemplates((current) => current.map((template) => template.code === updatedTemplate.code ? updatedTemplate : template));
        }
        notifications.show({ title: 'Round updated', message: saveRoundDefaultsGlobally ? 'Round saved and shared defaults updated for future competitions.' : 'Round configuration was saved.', color: 'green' });
      } else {
        const { data } = await api.post<ManagedQuizRound>(`/quiz/quizzes/${roundProgramme._id}/rounds`, payload);
        setProgrammeRounds((current) => [...current, data].sort((a, b) => a.order - b.order));
        notifications.show({ title: 'Round added', message: 'Quiz round configuration was saved.', color: 'green' });
      }
      setEditingRoundId(null);
      setNewRoundName('');
      setSelectedRoundTemplateCode(null);
      setSaveRoundDefaultsGlobally(false);
    } catch (error) {
      notifications.show({ title: 'Could not add round', message: errMsg(error), color: 'red' });
    } finally {
      setRoundSaving(false);
    }
  };

  const saveQuizQuestions = async () => {
    if (!questionQuiz) return;
    if ((questionQuiz.attemptCount ?? 0) > 0) {
      return notifications.show({ title: 'Question list is locked', message: 'Participants have already started or registered attempts. The question list cannot be changed.', color: 'yellow' });
    }
    if (!questionSelectionIds.length) {
      return notifications.show({ title: 'Select questions', message: 'A quiz needs at least one question before it can start.', color: 'yellow' });
    }
    try {
      await api.patch(`/quiz/quizzes/${questionQuiz._id}`, {
        questions: questionSelectionIds.map((questionId) => ({ questionId })),
      });
      notifications.show({ title: 'Questions saved', message: 'The quiz question list has been updated.', color: 'green' });
      setQuestionQuiz(null);
      await load();
    } catch (error) {
      notifications.show({ title: 'Could not save questions', message: errMsg(error), color: 'red' });
    }
  };

  const saveParticipants = async () => {
    if (!participantQuiz) return;
    try {
      if (user?.role === 'teacher' && !participantStudentIds.length) {
        return notifications.show({
          title: 'Select students',
          message: 'Choose students for the competition list. Group and house members are managed through the linked event.',
          color: 'yellow',
        });
      }
      const payload: Record<string, unknown> = {
        candidateStudentIds: participantStudentIds,
      };
      if (participantQuiz.participationMode === 'house') {
        if (participantHouseIds.length) payload.houseIds = participantHouseIds;
        else if (user?.role !== 'teacher') {
          return notifications.show({ title: 'Select houses', message: 'Choose at least one participating house.', color: 'yellow' });
        }
      } else if (participantQuiz.participationMode === 'team' && !participantTeamName.trim()) {
        return notifications.show({ title: 'Team name required', message: 'Enter a name for the team.', color: 'yellow' });
      }

      await api.patch(`/quiz/quizzes/${participantQuiz._id}`, payload);
      if (participantQuiz.participationMode === 'team') {
        await api.post(`/quiz/quizzes/${participantQuiz._id}/join`, {
          participantType: 'team',
          participantName: participantTeamName.trim(),
        });
      }
      notifications.show({
        title: 'Competition list saved',
        message: 'Selected students are shortlisted for this quiz. Group and house membership follows the linked event selection.',
        color: 'green',
      });
      setParticipantQuiz(null);
      await load();
    } catch (error) {
      notifications.show({ title: 'Could not update participants', message: errMsg(error), color: 'red' });
    }
  };

  const startQuiz = async (quiz: Quiz) => {
    try {
      await api.post(`/quiz/quizzes/${quiz._id}/start`);
      notifications.show({ title: 'Quiz is now live!', message: 'Participants can now join and submit answers.', color: 'green' });
      navigate(`/quiz/live/${quiz._id}`);
    } catch (error) {
      notifications.show({ title: 'Could not start quiz', message: errMsg(error), color: 'red' });
    }
  };

  const approveQuiz = async (quiz: Quiz, approvalStatus: 'approved' | 'rejected') => {
    try {
      await api.patch(`/quiz/quizzes/${quiz._id}/approve`, { approvalStatus });
      notifications.show({ title: `Quiz ${approvalStatus}`, message: 'Approval status updated.', color: 'green' });
      await load();
    } catch (error) {
      notifications.show({ title: 'Approval failed', message: errMsg(error), color: 'red' });
    }
  };

  const setQuizArchived = async (quiz: Quiz, archived: boolean) => {
    try {
      await api.patch(`/quiz/quizzes/${quiz._id}/${archived ? 'archive' : 'restore'}`);
      notifications.show({ title: archived ? 'Quiz archived' : 'Quiz restored', message: archived ? 'The quiz and its scoring history are preserved in the archive.' : 'The quiz is visible in the active list again.', color: 'green' });
      await load();
    } catch (error) {
      notifications.show({ title: archived ? 'Could not archive quiz' : 'Could not restore quiz', message: errMsg(error), color: 'red' });
    }
  };

  const deleteQuiz = async (quiz: Quiz) => {
    if (!window.confirm(`Delete quiz "${quiz.title}"?`)) return;
    try {
      await api.delete(`/quiz/quizzes/${quiz._id}`);
      notifications.show({ title: 'Quiz deleted', message: 'Quiz removed.', color: 'green' });
      await load();
    } catch (error) {
      notifications.show({ title: 'Could not delete quiz', message: errMsg(error), color: 'red' });
    }
  };

  const selectedEvent = events.find((item) => item._id === eventId);
  const selectedEventRound = selectedEvent?.rounds?.[roundIndex];
  const selectedRoundCategories = selectedEventRound?.questionCategories?.length
    ? selectedEventRound.questionCategories
    : selectedEvent?.competitionCategories ?? [];
  const selectedRoundTopics = selectedEventRound?.questionTopics ?? [];
  const roundUsesGkBank = selectedRoundCategories.includes('general_knowledge');
  const normalizedQuestionSearch = questionSearch.trim().toLowerCase();
  const filteredBankQuestions = bankQuestions.filter((q) => {
    if (normalizedQuestionSearch && ![q.text, q.textNepali, q.subject, q.topic, q.category].some((value) => value?.toLowerCase().includes(normalizedQuestionSearch))) return false;
    // Academic-based GK Growth may only use approved school-bank questions.
    if (quizPurpose === 'gk_growth' && !q.isApproved) return false;
    if (academicTopicFilters.length && !academicTopicFilters.includes(q.topic || '')) return false;
    if (selectedRoundCategories.length) {
      const matchesCategory = selectedRoundCategories.some((category) =>
        q.category === category || (category === 'general_knowledge' && q.subject.toLowerCase() === 'general knowledge'),
      );
      if (!matchesCategory) return false;
    } else if (!subject.trim() && !roundUsesGkBank) {
      return true;
    }
    if (selectedRoundTopics.length && !selectedRoundTopics.includes(q.topic || '')) return false;
    if (roundUsesGkBank) {
      return q.category === 'general_knowledge' || q.subject.toLowerCase() === 'general knowledge';
    }
    if (!subject.trim()) return true;
    return q.subject.toLowerCase() === subject.trim().toLowerCase() || q.subject.toLowerCase() === 'general knowledge';
  });

  const filteredSharedQuestions = sharedQuestions.filter((q) => {
    if (normalizedQuestionSearch && ![q.text, q.textNepali, q.subject, q.classLevel, q.topic, q.category].some((value) => value?.toLowerCase().includes(normalizedQuestionSearch))) return false;
    if (academicTopicFilters.length && !academicTopicFilters.includes(q.topic || '')) return false;
    if (sharedSubjectFilters.length && !sharedSubjectFilters.includes(q.subject)) return false;
    if (sharedClassFilters.length && !sharedClassFilters.includes(q.classLevel)) return false;
    if (sharedCategoryFilters.length && !sharedCategoryFilters.includes(q.category || '')) return false;
    if (sharedDifficultyFilters.length && !sharedDifficultyFilters.includes(q.difficulty)) return false;
    if (selectedRoundCategories.length && !selectedRoundCategories.includes(q.category ?? '')) return false;
    if (selectedRoundTopics.length && !selectedRoundTopics.includes(q.topic || '')) return false;
    if (subject.trim() && q.subject.toLowerCase() !== subject.trim().toLowerCase()) return false;
    return true;
  });
  const selectedSharedQuestionCount = sharedQuestions.filter((q) => selectedQuestionIds.includes(q._id)).length;
  const selectedManualQuestions: Array<{
    id: string; text: string; nepali?: string; details: string;
    options?: Array<{ text: string; textNepali?: string; isCorrect?: boolean }>;
    answer?: string; answerNepali?: string; explanation?: string; explanationNepali?: string;
    marks?: number; negativeMarks?: number; timeLimitSeconds?: number;
    mediaUrl?: string; mediaType?: 'image' | 'audio' | 'video';
  }> = selectedQuestionIds.flatMap((id) => {
    if (questionSource === 'shared_academic') {
      const question = sharedQuestions.find((item) => item._id === id);
      return question ? [{ id, text: question.text, nepali: question.textNepali, details: `Shared · ${question.subject} · Class ${question.classLevel} · ${question.difficulty}`, options: question.options, answer: question.correctAnswer, answerNepali: question.correctAnswerNepali, explanation: question.explanation, explanationNepali: question.explanationNepali, marks: question.marks, negativeMarks: question.negativeMarks, timeLimitSeconds: question.timeLimitSeconds, mediaUrl: question.mediaUrl, mediaType: question.mediaType }] : [];
    }
    if (questionSource === 'independent_gk') {
      const question = gkQuestions.find((item) => item._id === id);
      const category = typeof question?.categoryId === 'object' ? question.categoryId.name : undefined;
      return question ? [{ id, text: question.text, nepali: question.textNepali, details: [category, question.difficulty].filter(Boolean).join(' · ') || 'Independent GK', options: question.options, answer: question.correctAnswer, answerNepali: question.correctAnswerNepali, explanation: question.explanation, explanationNepali: question.explanationNepali, marks: question.marks, negativeMarks: question.negativeMarks, timeLimitSeconds: question.timeLimitSeconds, mediaUrl: question.mediaUrl, mediaType: question.mediaType }] : [];
    }
    const question = bankQuestions.find((item) => item._id === id);
    return question ? [{ id, text: question.text, nepali: question.textNepali, details: [question.subject, question.topic, question.difficulty].filter(Boolean).join(' · '), options: question.options, answer: question.correctAnswer, answerNepali: question.correctAnswerNepali, explanation: question.explanation, explanationNepali: question.explanationNepali, marks: question.marks, negativeMarks: question.negativeMarks, timeLimitSeconds: question.timeLimitSeconds, mediaUrl: question.mediaUrl, mediaType: question.mediaType }] : [];
  });



  useEffect(() => {
    if (!questionQuiz) return;
    const source = (questionQuiz as Quiz & { questionSource?: string }).questionSource ?? 'academic_bank';
    const query = managerQuestionSearch.trim();
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setManagerSearching(true);
      try {
        if (source === 'independent_gk') {
          const response = await api.get<PaginatedResponse<IndependentGkQuestion>>('/gk/questions', {
            params: { page: 1, limit: 100, status: 'approved', search: query || undefined },
          });
          if (cancelled) return;
          setGkQuestions((previous) => {
            const byId = new Map(previous.map((item) => [item._id, item]));
            response.data.data.forEach((item) => byId.set(item._id, item));
            return [...byId.values()];
          });
          setQuestionPages((previous) => ({ ...previous, independent_gk: {
            page: 1, total: response.data.pagination.total,
            totalPages: Math.max(response.data.pagination.totalPages, 1),
          } }));
        } else if (source === 'shared_academic') {
          const response = await api.get<PaginatedResponse<SharedAcademicQuestion>>('/quiz/questions/shared-library', {
            params: { page: 1, limit: 100, search: query || undefined },
          });
          if (cancelled) return;
          setSharedQuestions((previous) => {
            const byId = new Map(previous.map((item) => [item._id, item]));
            response.data.data.forEach((item) => byId.set(item._id, item));
            return [...byId.values()];
          });
          setQuestionPages((previous) => ({ ...previous, shared_academic: {
            page: 1, total: response.data.pagination.total,
            totalPages: Math.max(response.data.pagination.totalPages, 1),
          } }));
        } else {
          const response = await api.get<PaginatedResponse<Question>>('/quiz/questions', {
            params: { page: 1, limit: 100, search: query || undefined },
          });
          if (cancelled) return;
          setBankQuestions((previous) => {
            const byId = new Map(previous.map((item) => [item._id, item]));
            response.data.data.forEach((item) => byId.set(item._id, item));
            return [...byId.values()];
          });
          setQuestionPages((previous) => ({ ...previous, academic_bank: {
            page: 1, total: response.data.pagination.total,
            totalPages: Math.max(response.data.pagination.totalPages, 1),
          } }));
        }
      } catch (error) {
        if (!cancelled) notifications.show({
          title: 'Could not search question bank', message: errMsg(error), color: 'red',
        });
      } finally {
        if (!cancelled) setManagerSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [questionQuiz, managerQuestionSearch]);

  const loadMoreManagedQuestions = async () => {
    if (!questionQuiz || managerLoadingMore) return;
    const source = (questionQuiz as Quiz & { questionSource?: string }).questionSource ?? 'academic_bank';
    const pageKey: QuestionSource = source === 'independent_gk'
      ? 'independent_gk'
      : source === 'shared_academic' ? 'shared_academic' : 'academic_bank';
    const current = questionPages[pageKey];
    if (current.page >= current.totalPages) return;
    const page = current.page + 1;
    setManagerLoadingMore(true);
    try {
      const params = { page, limit: 100, search: managerQuestionSearch.trim() || undefined };
      if (pageKey === 'independent_gk') {
        const response = await api.get<PaginatedResponse<IndependentGkQuestion>>('/gk/questions', {
          params: { ...params, status: 'approved' },
        });
        setGkQuestions((previous) => {
          const byId = new Map(previous.map((item) => [item._id, item]));
          response.data.data.forEach((item) => byId.set(item._id, item));
          return [...byId.values()];
        });
        setQuestionPages((previous) => ({ ...previous, independent_gk: {
          page: response.data.pagination.page, total: response.data.pagination.total,
          totalPages: Math.max(response.data.pagination.totalPages, 1),
        } }));
      } else if (pageKey === 'shared_academic') {
        const response = await api.get<PaginatedResponse<SharedAcademicQuestion>>('/quiz/questions/shared-library', { params });
        setSharedQuestions((previous) => {
          const byId = new Map(previous.map((item) => [item._id, item]));
          response.data.data.forEach((item) => byId.set(item._id, item));
          return [...byId.values()];
        });
        setQuestionPages((previous) => ({ ...previous, shared_academic: {
          page: response.data.pagination.page, total: response.data.pagination.total,
          totalPages: Math.max(response.data.pagination.totalPages, 1),
        } }));
      } else {
        const response = await api.get<PaginatedResponse<Question>>('/quiz/questions', { params });
        setBankQuestions((previous) => {
          const byId = new Map(previous.map((item) => [item._id, item]));
          response.data.data.forEach((item) => byId.set(item._id, item));
          return [...byId.values()];
        });
        setQuestionPages((previous) => ({ ...previous, academic_bank: {
          page: response.data.pagination.page, total: response.data.pagination.total,
          totalPages: Math.max(response.data.pagination.totalPages, 1),
        } }));
      }
    } catch (error) {
      notifications.show({ title: 'Could not load more questions', message: errMsg(error), color: 'red' });
    } finally {
      setManagerLoadingMore(false);
    }
  };

  const getManagedQuestion = (questionId: string): QuizQuestionSnapshot | undefined => {
    const savedSnapshot = questionQuiz?.questions?.find((item) => item.questionId === questionId);
    if (savedSnapshot) return savedSnapshot;

    const source = (questionQuiz as (Quiz & { questionSource?: string }) | null)?.questionSource;
    if (source === 'independent_gk') {
      const question = gkQuestions.find((item) => item._id === questionId);
      if (!question) return undefined;
      const category = typeof question.categoryId === 'object' ? question.categoryId?.name : question.categoryId;
      return {
        questionId, order: questionSelectionIds.indexOf(questionId) + 1,
        marks: question.marks ?? 1, negativeMarks: question.negativeMarks ?? 0,
        timeLimitSeconds: question.timeLimitSeconds, text: question.text,
        textNepali: question.textNepali, source: 'independent_gk',
        type: question.type as QuizQuestionSnapshot['type'], options: question.options,
        correctAnswer: question.correctAnswer, correctAnswerNepali: question.correctAnswerNepali,
        explanation: question.explanation, mediaUrl: question.mediaUrl, mediaType: question.mediaType,
        subject: category || 'General Knowledge', difficulty: question.difficulty,
      };
    }
    if (source === 'shared_academic') {
      const question = sharedQuestions.find((item) => item._id === questionId);
      if (!question) return undefined;
      return {
        questionId, order: questionSelectionIds.indexOf(questionId) + 1,
        marks: question.marks ?? 1, negativeMarks: question.negativeMarks ?? 0,
        timeLimitSeconds: question.timeLimitSeconds, text: question.text,
        textNepali: question.textNepali, source: 'shared_academic',
        type: question.type as QuizQuestionSnapshot['type'], options: question.options,
        correctAnswer: question.correctAnswer, correctAnswerNepali: question.correctAnswerNepali,
        explanation: question.explanation, mediaUrl: question.mediaUrl, mediaType: question.mediaType,
        subject: question.subject, difficulty: question.difficulty,
      };
    }
    const question = bankQuestions.find((item) => item._id === questionId);
    if (!question) return undefined;
    return {
      questionId, order: questionSelectionIds.indexOf(questionId) + 1,
      marks: question.marks ?? 1, negativeMarks: question.negativeMarks ?? 0,
      timeLimitSeconds: question.timeLimitSeconds, text: question.text,
      textNepali: question.textNepali, source: 'academic_bank', type: question.type,
      options: question.options, correctAnswer: question.correctAnswer,
      correctAnswerNepali: question.correctAnswerNepali, explanation: question.explanation,
      mediaUrl: question.mediaUrl, mediaType: question.mediaType,
      subject: question.subject, difficulty: question.difficulty,
    };
  };

  const managedQuestionTotalMarks = questionSelectionIds.reduce(
    (total, questionId) => total + (getManagedQuestion(questionId)?.marks ?? 0), 0,
  );
  const questionEditingLocked = (questionQuiz?.attemptCount ?? 0) > 0;

  const participantQuizSlot = (participantQuiz as (Quiz & { timetableSlot?: TeacherSlot }) | null)?.timetableSlot;
  const participantQuizClassId = participantQuiz
    ? (typeof participantQuiz.classId === 'object' && participantQuiz.classId
        ? participantQuiz.classId._id
        : participantQuiz.classId)
    : undefined;
  const participantTeacherSlots = teacherSlots.filter((slot) => {
    if (participantQuizSlot) {
      return slot.classId === participantQuizSlot.classId
        && slot.academicYearId === participantQuizSlot.academicYearId
        && slot.sessionType === participantQuizSlot.sessionType
        && slot.subjectId === participantQuizSlot.subjectId
        && slot.periodId === participantQuizSlot.periodId
        && slot.dayOfWeek === participantQuizSlot.dayOfWeek;
    }
    return Boolean(participantQuizClassId && slot.classId === participantQuizClassId);
  });

  void searchingQuestions;
  void staffUsers;
  void selectedStudentIds;
  void setRoundIndex;
  void setDurationMinutes;
  void perQuestionSeconds;
  void setPerQuestionSeconds;
  void setPassingMarks;
  void setNegativeMarkingEnabled;
  void setShowLeaderboardLive;
  void setLiveDeliveryMode;
  void setPickMode;
  void setAutoCount;
  void setAutoDifficulty;
  void setSharedSubjectFilters;
  void setSharedClassFilters;
  void setSharedCategoryFilters;
  void setSharedDifficultyFilters;
  void loadMoreQuestions;
  void filteredBankQuestions;
  void filteredSharedQuestions;
  void selectedSharedQuestionCount;
  void selectedManualQuestions;

  return (
    <Stack gap="xl" className="quiz-page">
      <Group justify="space-between" align="flex-end">
        <div>
          <Text size="sm" c="dimmed" fw={600} mb={4}>QUIZ & EVENT MANAGEMENT</Text>
          <Title order={1}>Quiz management</Title>
          <Text c="dimmed" mt={6}>
            Create, schedule, and conduct subject-wise classroom quizzes, class/house quizzes, and competition event quizzes.
          </Text>
        </div>
        {isStaff && (
          <Button leftSection={<IconPlus size={17} />} onClick={openCreateModal}>
            Create quiz
          </Button>
        )}
      </Group>

      <Card withBorder radius="md" padding="md">
        <Group justify="space-between" wrap="wrap" gap="md">
          <SegmentedControl
            value={programmeFilter}
            onChange={setProgrammeFilter}
            data={[
              { value: 'all', label: 'All programmes' },
              { value: 'subject_classroom', label: 'Subject classroom' },
              { value: 'class_house', label: 'Class / House' },
              { value: 'competition_event', label: 'Competition event' },
            ]}
          />
          {isStaff && <SegmentedControl
            value={showArchived ? 'archived' : 'active'}
            onChange={(value) => setShowArchived(value === 'archived')}
            data={[{ value: 'active', label: 'Active quizzes' }, { value: 'archived', label: 'Archived' }]}
          />}
          <Select
            placeholder="All statuses"
            clearable
            w={180}
            value={statusFilter}
            onChange={setStatusFilter}
            data={['draft', 'scheduled', 'live', 'paused', 'completed', 'cancelled'].map((s) => ({
              value: s,
              label: s.charAt(0).toUpperCase() + s.slice(1),
            }))}
          />
        </Group>
      </Card>

      {loading ? (
        <Text c="dimmed">Loading quizzes…</Text>
      ) : quizzes.length === 0 ? (
        <Card withBorder radius="md" padding="xl">
          <Stack align="center" py="lg">
            <Title order={3}>No quizzes yet</Title>
            <Text c="dimmed" ta="center">
              {isStaff
                ? 'Create a quiz from the Question Bank for a subject period, class/house match, or competition event.'
                : 'Quizzes assigned to your class, house, or events will appear here.'}
            </Text>
            {isStaff && <Button onClick={openCreateModal}>Create first quiz</Button>}
          </Stack>
        </Card>
      ) : (
        <Card withBorder radius="md" padding="lg">
          <Table.ScrollContainer minWidth={900}>
            <Table verticalSpacing="md" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Quiz</Table.Th>
                  <Table.Th>Programme</Table.Th>
                  <Table.Th>Scope</Table.Th>
                  <Table.Th>Config</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Actions</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {quizzes.map((quiz) => {
                  const classInfo =
                    typeof quiz.classId === 'object' && quiz.classId
                      ? `${quiz.classId.className} ${quiz.classId.section}`
                      : quiz.className
                        ? `${quiz.className} ${quiz.section || ''}`.trim()
                        : null;
                  const eventInfo = typeof quiz.eventId === 'object' && quiz.eventId ? quiz.eventId.name : null;

                  return (
                    <Table.Tr key={quiz._id}>
                      <Table.Td>
                        <Text fw={600} size="sm">{quiz.title}</Text>
                        <Text size="xs" c="dimmed">
                          {quiz.subject || 'General'} · {quiz.questions.length} Qs · {quiz.totalMarks} marks
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Badge variant="light" size="xs">{programmeLabels[quiz.programmeType]}</Badge>
                        <Text size="xs" c="dimmed" mt={4} tt="capitalize">Mode: {quiz.participationMode}</Text>
                      </Table.Td>
                      <Table.Td>
                        {classInfo && <Text size="xs">Class {classInfo}</Text>}
                        {eventInfo && <Text size="xs" c="indigo">Event: {eventInfo}</Text>}
                        {quiz.roundName && <Text size="xs" c="dimmed">Round: {quiz.roundName}</Text>}
                        {quiz.adminException && <Badge size="xs" color="orange" variant="dot">Admin exception</Badge>}
                      </Table.Td>
                      <Table.Td>
                        <Text size="xs">{quiz.durationMinutes} min · {quiz.perQuestionSeconds}s/Q</Text>
                        <Text size="xs" c="dimmed">{quiz.attemptCount ?? 0} participants</Text>
                      </Table.Td>
                      <Table.Td>
                        <Group gap={6}>
                          <Badge color={statusColors[quiz.status] || 'gray'} variant="light" tt="capitalize">
                            {quiz.status}
                          </Badge>
                          {quiz.isArchived && <Badge color="gray" size="xs" variant="outline">Archived</Badge>}
                          {quiz.approvalStatus === 'pending' && (
                            <Badge color="yellow" size="xs" variant="outline">Pending approval</Badge>
                          )}
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        <Group gap="xs">
                          {isStaff && !showArchived && Boolean(quiz.selectionDate) && (
                            <>
                              <Button size="xs" variant="light" color="orange" onClick={() => void openSelectionRoster(quiz)}>Selection</Button>
                              <Button size="xs" variant="light" color="teal" onClick={() => void generateSelectionPin(quiz)}>Session PIN</Button>
                              <Button size="xs" variant="filled" color="violet" onClick={() => void openProgrammeRounds(quiz)}>Final rounds</Button>
                            </>
                          )}
                          {isStaff && !showArchived && !quiz.selectionDate && (
                            <Button size="xs" variant="filled" color="violet" leftSection={<IconPlus size={13} />} onClick={() => void openProgrammeRounds(quiz)}>
                              Rounds
                            </Button>
                          )}
                          {isStaff && !showArchived && (quiz.status === 'draft' || quiz.status === 'scheduled') && (
                            <Button
                              size="xs"
                              color="green"
                              leftSection={<IconPlayerPlay size={14} />}
                              onClick={() => void startQuiz(quiz)}
                            >
                              Start live
                            </Button>
                          )}
                          {(quiz.status === 'live' || quiz.status === 'paused') && (
                            <Button
                              size="xs"
                              color={user?.role === 'student' ? 'indigo' : 'green'}
                              variant="filled"
                              leftSection={<IconPlayerPlay size={14} />}
                              onClick={() => navigate(`/quiz/live/${quiz._id}`)}
                            >
                              {user?.role === 'student' ? 'Join live' : 'Open live console'}
                            </Button>
                          )}
                          {isAcademicStaff && !showArchived && quiz.approvalStatus === 'pending' && (
                            <Button
                              size="xs"
                              variant="light"
                              color="teal"
                              leftSection={<IconCheck size={14} />}
                              onClick={() => void approveQuiz(quiz, 'approved')}
                            >
                              Approve
                            </Button>
                          )}
                          <Button
                            size="xs"
                            variant="light"
                            leftSection={<IconTrophy size={14} />}
                            onClick={() => navigate(`/quiz/results/${quiz._id}`)}
                          >
                            Results
                          </Button>
                          {isStaff && !showArchived && ['draft', 'scheduled'].includes(quiz.status) && (
                            <Button size="xs" variant="light" onClick={() => openQuestionManager(quiz)}>
                              Questions
                            </Button>
                          )}
                          {isStaff && !showArchived && ['draft', 'scheduled'].includes(quiz.status) && !quiz.eventId && (
                            <Button size="xs" variant="light" onClick={() => openParticipants(quiz)}>
                              Participants
                            </Button>
                          )}
                          {isStaff && quiz.status !== 'live' && quiz.status !== 'paused' && (
                            <Button size="xs" variant="light" color={showArchived ? 'teal' : 'gray'} leftSection={<IconArchive size={14} />} onClick={() => void setQuizArchived(quiz, !showArchived)}>
                              {showArchived ? 'Restore' : 'Archive'}
                            </Button>
                          )}
                          {isStaff && !showArchived && quiz.status !== 'live' && (
                            <Button
                              size="xs"
                              variant="subtle"
                              color="red"
                              disabled={(quiz.attemptCount ?? 0) > 0}
                              title={(quiz.attemptCount ?? 0) > 0 ? 'Cannot delete a quiz with participant attempts; history is preserved.' : 'Delete quiz'}
                              onClick={() => void deleteQuiz(quiz)}
                            >
                              <IconTrash size={14} />
                            </Button>
                          )}
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Card>
      )}

      <Modal opened={Boolean(pinQuiz)} onClose={() => { setPinQuiz(null); setGeneratedPin(''); }} title={`Student access PIN · ${pinQuiz?.title ?? ''}`} centered>
        <Stack gap="md">
          <Text size="sm" c="dimmed">Generate a six-digit PIN for this selection session. Students must sign in with their own accounts and enter this PIN during the scheduled live window.</Text>
          {pinGenerating ? <Loader /> : generatedPin ? (
            <>
              <Alert color="teal" title="Share this PIN with eligible students">This PIN is shown only now. Keep it private and share it only with the students taking this selection.</Alert>
              <Title order={1} ta="center" ff="monospace" style={{ letterSpacing: 8 }}>{generatedPin}</Title>
              <Button variant="light" onClick={() => { void navigator.clipboard?.writeText(generatedPin); notifications.show({ title: 'PIN copied', message: 'The session PIN was copied.', color: 'green' }); }}>Copy PIN</Button>
              <Button variant="default" onClick={() => { setPinQuiz(null); setGeneratedPin(''); }}>Close</Button>
            </>
          ) : <Text c="dimmed" size="sm">Preparing a secure PIN…</Text>}
        </Stack>
      </Modal>

      <Modal opened={Boolean(selectionQuiz)} onClose={() => setSelectionQuiz(null)} title={`Selection ranking · ${selectionQuiz?.title ?? ''}`} size="xl" centered>
        <Stack gap="sm">
          <Group justify="space-between"><Text size="sm" c="dimmed">Eligible students from the quiz's configured candidate list, class/section or linked event.</Text><Badge color="blue">{selectionRoster.length} students</Badge></Group>
          {selectionLoading ? <Loader /> : selectionRoster.length === 0 ? <Alert color="yellow" title="No eligible students found">Check the class/section or candidate roster configured when this quiz was created.</Alert> : (
            <Table.ScrollContainer minWidth={760}><Table striped highlightOnHover>
              <Table.Thead><Table.Tr><Table.Th>Rank</Table.Th><Table.Th>Roll</Table.Th><Table.Th>Admission no.</Table.Th><Table.Th>Student</Table.Th><Table.Th>Class</Table.Th><Table.Th>House</Table.Th><Table.Th ta="right">Marks</Table.Th><Table.Th>Status</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{selectionRoster.map((student) => <Table.Tr key={student.studentId}>
                <Table.Td><Badge color={student.rank <= 3 ? 'yellow' : 'gray'}>#{student.rank}</Badge></Table.Td><Table.Td>{student.rollNumber ?? '—'}</Table.Td><Table.Td>{student.admissionNumber}</Table.Td><Table.Td fw={600}>{student.name}</Table.Td><Table.Td>{student.className} {student.section}</Table.Td><Table.Td>{student.houseName || '—'}</Table.Td><Table.Td ta="right"><Text fw={700} ff="monospace">{student.marks}</Text></Table.Td><Table.Td><Badge color={student.attemptStatus === 'not_attempted' ? 'gray' : 'teal'}>{student.attemptStatus.replaceAll('_',' ')}</Badge></Table.Td>
              </Table.Tr>)}</Table.Tbody>
            </Table></Table.ScrollContainer>
          )}
          <Group justify="flex-end"><Button variant="default" onClick={() => setSelectionQuiz(null)}>Close</Button></Group>
        </Stack>
      </Modal>

      <Modal
        opened={Boolean(questionQuiz)}
        onClose={() => setQuestionQuiz(null)}
        title="Manage quiz questions"
        size="lg"
        centered
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">{questionQuiz?.title} · select questions from {(questionQuiz as (Quiz & { questionSource?: string }) | null)?.questionSource === 'independent_gk' ? 'Global Independent GK Bank' : (questionQuiz as (Quiz & { questionSource?: string }) | null)?.questionSource === 'shared_academic' ? 'Shared Academic Library' : 'School Academic Question Bank'}</Text>
          {questionEditingLocked && (
            <Card withBorder radius="md" padding="sm">
              <Text size="sm" fw={600} c="orange">Question editing is locked because this quiz already has {questionQuiz?.attemptCount} participant attempt(s). The saved questions remain available for review, but cannot be added, removed, or reordered.</Text>
            </Card>
          )}
          <Card withBorder radius="md" padding="sm">
            <Group justify="space-between" mb="xs">
              <Text fw={700} size="sm">Current question order</Text>
              <Badge color="teal" variant="light">{questionSelectionIds.length} selected · {managedQuestionTotalMarks} marks</Badge>
            </Group>
            {questionSelectionIds.length === 0 ? (
              <Text size="xs" c="dimmed">No questions selected. Choose questions from the bank below.</Text>
            ) : (
              <Stack gap="xs" mah={280} style={{ overflowY: 'auto' }}>
                {questionSelectionIds.map((questionId, index) => {
                  const snapshot = getManagedQuestion(questionId);
                  if (!snapshot) return (
                    <Group key={questionId} justify="space-between">
                      <Text size="xs">{index + 1}. Question details will load from the selected bank below.</Text>
                      <Button size="compact-xs" color="red" variant="subtle" disabled={questionEditingLocked} onClick={() => setQuestionSelectionIds((current) => current.filter((id) => id !== questionId))}>Remove</Button>
                    </Group>
                  );
                  return (
                    <Card key={questionId} withBorder radius="sm" padding="xs">
                      <Group justify="space-between" align="flex-start" wrap="nowrap">
                        <Stack gap={3} style={{ flex: 1 }}>
                          <Text size="xs" fw={700}>{index + 1}. {snapshot.text}</Text>
                          {snapshot.textNepali && <Text size="xs" c="dimmed">{snapshot.textNepali}</Text>}
                          <Group gap={5}>
                            {snapshot.subject && <Badge size="xs" variant="light">{snapshot.subject}</Badge>}
                            {snapshot.difficulty && <Badge size="xs" variant="light">{snapshot.difficulty}</Badge>}
                            <Badge size="xs">{snapshot.marks} mark(s)</Badge>
                            {snapshot.negativeMarks > 0 && <Badge size="xs" color="red">−{snapshot.negativeMarks}</Badge>}
                            {snapshot.timeLimitSeconds && <Badge size="xs">{snapshot.timeLimitSeconds}s</Badge>}
                          </Group>
                          {snapshot.mediaUrl && (
                            snapshot.mediaType === 'image'
                              ? <img src={snapshot.mediaUrl} alt="Question media" style={{ maxWidth: 160, maxHeight: 100, objectFit: 'contain' }} />
                              : snapshot.mediaType === 'audio'
                                ? <audio controls src={snapshot.mediaUrl} style={{ maxWidth: '100%' }} />
                                : <video controls src={snapshot.mediaUrl} style={{ maxWidth: 200, maxHeight: 120 }} />
                          )}
                          {snapshot.options?.map((option, optionIndex) => (
                            <Group key={optionIndex} gap={6} wrap="nowrap">
                              <Badge size="xs" color={option.isCorrect ? 'teal' : 'gray'}>{String.fromCharCode(65 + optionIndex)}</Badge>
                              <Text size="xs" c={option.isCorrect ? 'teal' : undefined}>{option.text}</Text>
                              {option.textNepali && <Text size="xs" c="dimmed">{option.textNepali}</Text>}
                            </Group>
                          ))}
                          {snapshot.correctAnswer && <Text size="xs" c="teal" fw={600}>Answer: {snapshot.correctAnswer}{snapshot.correctAnswerNepali ? ` · ${snapshot.correctAnswerNepali}` : ''}</Text>}
                          {snapshot.explanation && <Text size="xs" c="dimmed">Explanation: {snapshot.explanation}</Text>}
                        </Stack>
                        <Stack gap={3}>
                          <Button size="compact-xs" variant="light" disabled={questionEditingLocked || index === 0} onClick={() => setQuestionSelectionIds((current) => {
                            const next = [...current]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; return next;
                          })} aria-label="Move question up"><IconArrowUp size={13} /></Button>
                          <Button size="compact-xs" variant="light" disabled={questionEditingLocked || index === questionSelectionIds.length - 1} onClick={() => setQuestionSelectionIds((current) => {
                            const next = [...current]; [next[index], next[index + 1]] = [next[index + 1], next[index]]; return next;
                          })} aria-label="Move question down"><IconArrowDown size={13} /></Button>
                          <Button size="compact-xs" variant="subtle" color="red" disabled={questionEditingLocked} onClick={() => setQuestionSelectionIds((current) => current.filter((id) => id !== questionId))}>Remove</Button>
                        </Stack>
                      </Group>
                    </Card>
                  );
                })}
              </Stack>
            )}
          </Card>
          {!questionEditingLocked && <Text size="xs" c="dimmed">Add or remove questions below. Use the arrows above to set their final order before saving.</Text>}
          {!questionEditingLocked && <TextInput
            size="sm"
            placeholder="Search English, Nepali, subject, topic or category"
            value={managerQuestionSearch}
            onChange={(event) => setManagerQuestionSearch(event.currentTarget.value)}
            rightSection={managerSearching ? <Text size="xs" c="blue">…</Text> : null}
          />}
          {!questionEditingLocked && <Stack gap="xs" mah={300} style={{ overflowY: 'auto' }}>
            {(questionQuiz as (Quiz & { questionSource?: string }) | null)?.questionSource === 'independent_gk'
              ? gkQuestions.filter((question) => !managerQuestionSearch.trim() || [question.text, question.textNepali, question.difficulty, typeof question.categoryId === 'object' ? question.categoryId?.name : question.categoryId].some((value) => value?.toLowerCase().includes(managerQuestionSearch.trim().toLowerCase()))).map((question) => (
                <Checkbox
                  key={question._id}
                  checked={questionSelectionIds.includes(question._id)}
                  onChange={(event) => {
                    const checked = event.currentTarget.checked;
                    setQuestionSelectionIds((previous) => checked
                      ? [...previous, question._id]
                      : previous.filter((id) => id !== question._id));
                  }}
                  label={<Group gap="xs"><Text size="xs" fw={500}>{question.text}</Text>{question.textNepali && <Text size="xs" c="dimmed">{question.textNepali}</Text>}<Badge size="xs" variant="light">{question.difficulty}</Badge><Badge size="xs" color="teal">Approved</Badge></Group>}
                />
              ))
              : (questionQuiz as (Quiz & { questionSource?: string }) | null)?.questionSource === 'shared_academic'
                ? sharedQuestions
                .filter((question) => {
                  if (managerQuestionSearch.trim() && ![question.text, question.textNepali, question.subject, question.classLevel, question.topic, question.category].some((value) => value?.toLowerCase().includes(managerQuestionSearch.trim().toLowerCase()))) return false;
                  const linkedEventId = typeof questionQuiz?.eventId === 'string'
                    ? questionQuiz.eventId
                    : questionQuiz?.eventId?._id;
                  const linkedRoundIndex = (questionQuiz as (Quiz & { roundIndex?: number }) | null)?.roundIndex ?? 0;
                  const linkedRound = events.find((item) => item._id === linkedEventId)?.rounds?.[linkedRoundIndex];
                  const categories = linkedRound?.questionCategories?.length
                    ? linkedRound.questionCategories
                    : events.find((item) => item._id === linkedEventId)?.competitionCategories ?? [];
                  const topics = linkedRound?.questionTopics ?? [];
                  if (categories.length && !categories.includes(question.category ?? '')) return false;
                  if (topics.length && !topics.includes(question.topic || '')) return false;
                  return true;
                })
                .map((question) => (
                  <Checkbox
                    key={question._id}
                    checked={questionSelectionIds.includes(question._id)}
                    onChange={(event) => {
                      const checked = event.currentTarget.checked;
                      setQuestionSelectionIds((previous) => checked
                        ? [...previous, question._id]
                        : previous.filter((id) => id !== question._id));
                    }}
                    label={<Group gap="xs"><Text size="xs" fw={500}>{question.text}</Text>{question.textNepali && <Text size="xs" c="dimmed">{question.textNepali}</Text>}<Badge size="xs" variant="light">{question.subject}</Badge><Badge size="xs" color="teal">Shared · Approved</Badge></Group>}
                  />
                ))
              : bankQuestions
              .filter((question) => {
                if (managerQuestionSearch.trim() && ![question.text, question.textNepali, question.subject, question.classLevel, question.topic, question.category].some((value) => value?.toLowerCase().includes(managerQuestionSearch.trim().toLowerCase()))) return false;
                if (questionQuiz?.purpose === 'gk_growth' && !question.isApproved) return false;
                const linkedEventId = typeof questionQuiz?.eventId === 'string'
                  ? questionQuiz.eventId
                  : questionQuiz?.eventId?._id;
                const linkedRoundIndex = (questionQuiz as (Quiz & { roundIndex?: number }) | null)?.roundIndex ?? 0;
                const linkedRound = events.find((item) => item._id === linkedEventId)?.rounds?.[linkedRoundIndex];
                const categories = linkedRound?.questionCategories?.length
                  ? linkedRound.questionCategories
                  : events.find((item) => item._id === linkedEventId)?.competitionCategories ?? [];
                const topics = linkedRound?.questionTopics ?? [];
                if (categories.length && !categories.some((category) =>
                  question.category === category || (category === 'general_knowledge' && question.subject.toLowerCase() === 'general knowledge'),
                )) return false;
                if (topics.length && !topics.includes(question.topic || '')) return false;
                return true;
              })
              .map((question) => (
                <Checkbox
                  key={question._id}
                  checked={questionSelectionIds.includes(question._id)}
                  onChange={(event) => {
                    const checked = event.currentTarget.checked;
                    setQuestionSelectionIds((previous) => checked
                      ? [...previous, question._id]
                      : previous.filter((id) => id !== question._id));
                  }}
                  label={
                    <Group gap="xs">
                      <Text size="xs" fw={500}>{question.text}</Text>
                      <Badge size="xs" variant="light">{question.subject}</Badge>
                      <Badge size="xs" color={question.isApproved ? 'teal' : 'yellow'}>
                        {question.isApproved ? 'Approved' : 'Pending'}
                      </Badge>
                    </Group>
                  }
                />
              ))}
          </Stack>}
          {!questionEditingLocked && (() => {
            const source = (questionQuiz as (Quiz & { questionSource?: string }) | null)?.questionSource ?? 'academic_bank';
            const pageKey: QuestionSource = source === 'independent_gk'
              ? 'independent_gk'
              : source === 'shared_academic' ? 'shared_academic' : 'academic_bank';
            const page = questionPages[pageKey];
            return page.page < page.totalPages ? (
              <Button size="xs" variant="light" loading={managerLoadingMore} disabled={managerSearching} onClick={() => void loadMoreManagedQuestions()}>
                Load more questions (100)
              </Button>
            ) : null;
          })()}
          <Text size="xs" c="dimmed">{questionSelectionIds.length} question(s) selected.{questionEditingLocked ? ' This list is read-only to preserve participant attempt history.' : " Saving replaces the quiz's question list with this selection."}</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setQuestionQuiz(null)}>Close</Button>
            {!questionEditingLocked && <Button onClick={() => void saveQuizQuestions()}>Save questions</Button>}
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={Boolean(participantQuiz)}
        onClose={() => setParticipantQuiz(null)}
        title="Manage quiz participants"
        centered
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            {participantQuiz?.title} · {participantQuiz?.participationMode}
          </Text>
          {user?.role === 'teacher' ? (
            <Stack gap="sm">
              <Text fw={600}>Period-wise student selection</Text>
              <Group gap="xs">
                <Badge color="blue" variant="light">Academic year: {teacherAcademicYearName || 'Not configured'}</Badge>
                <Badge color="teal" variant="light">Regular timetable</Badge>
              </Group>
              <Text size="xs" c="dimmed">
                Each timetable period is shown separately with its assigned class, section, and subject. Only active students currently enrolled in that class section for the selected academic year are listed. Select or deselect students directly; period-wise subject quizzes do not use a recommendation step.
              </Text>
              <Group grow align="flex-end">
                <Select
                  label="Filter by day"
                  placeholder="All days"
                  clearable
                  searchable
                  data={[...new Set(teacherSlots.map((slot) => slot.dayOfWeek))].map((day) => ({ value: day, label: day }))}
                  value={participantDayFilter}
                  onChange={setParticipantDayFilter}
                />
                <Select
                  label="Filter by period"
                  placeholder="All periods"
                  clearable
                  data={[...new Set(teacherSlots.map((slot) => slot.periodNumber))].sort((a, b) => a - b).map((period) => ({ value: String(period), label: `Period ${period}` }))}
                  value={participantPeriodFilter}
                  onChange={setParticipantPeriodFilter}
                />
              </Group>
              <Text size="xs" fw={600}>Matching timetable periods and class sections</Text>
              {participantTeacherSlots
                .filter((slot) => (!participantDayFilter || slot.dayOfWeek === participantDayFilter)
                  && (!participantPeriodFilter || slot.periodNumber === Number(participantPeriodFilter)))
                .map((slot, index) => {
                  // Compare both populated and unpopulated Mongoose references consistently.
                  const slotStudents = students.filter((student) => {
                    const currentClassId = typeof student.currentClassId === 'object' && student.currentClassId
                      ? student.currentClassId._id
                      : student.currentClassId;
                    return String(currentClassId || '') === String(slot.classId);
                  });
                  return (
                    <Card key={`${slot.classId}:${slot.periodId}:${slot.dayOfWeek}:${index}`} withBorder radius="md" padding="sm">
                      <Group justify="space-between" mb="xs">
                        <div>
                          <Text fw={700} size="sm">{slot.dayOfWeek} · Period {slot.periodNumber}</Text>
                          <Text size="sm" fw={600}>Subject: {slot.subjectName}</Text>
                          <Text size="xs" c="dimmed">{slot.startTime}–{slot.endTime}</Text>
                        </div>
                        <Stack gap={2} align="flex-end">
                          <Badge variant="filled" color="blue">Class: {slot.className}</Badge>
                          <Badge variant="light" color="cyan">Section: {slot.section}</Badge>
                        </Stack>
                      </Group>
                      {slotStudents.length ? (
                        <Stack gap={6}>
                          {slotStudents.map((student) => {
                            const studentName = `${student.firstName} ${student.middleName ? student.middleName + ' ' : ''}${student.lastName}`;
                            const selected = participantStudentIds.includes(student._id);
                            return (
                              <Group key={student._id} justify="space-between" wrap="nowrap">
                                <Checkbox
                                  checked={selected}
                                  onChange={(event) => {
                                    const checked = event.currentTarget.checked;
                                    setParticipantStudentIds((current) => checked
                                      ? [...new Set([...current, student._id])]
                                      : current.filter((id) => id !== student._id));
                                  }}
                                  label={`${studentName} · ${student.admissionNumber}`}
                                  style={{ flex: 1 }}
                                />
                                <Badge color={selected ? 'teal' : 'gray'} variant="light">
                                  {selected ? 'Selected' : 'Not selected'}
                                </Badge>
                              </Group>
                            );
                          })}
                        </Stack>
                      ) : (
                        <Text size="xs" c="dimmed">No active students found in this class section.</Text>
                      )}
                    </Card>
                  );
                })}
              {participantTeacherSlots.length > 0 && participantTeacherSlots.filter((slot) =>
                (!participantDayFilter || slot.dayOfWeek === participantDayFilter)
                && (!participantPeriodFilter || slot.periodNumber === Number(participantPeriodFilter))
              ).length === 0 && (
                <Text c="dimmed" size="sm">No class section is assigned for this day and period in your current-year regular timetable.</Text>
              )}
              {!participantTeacherSlots.length && (
                <Text c="dimmed" size="sm">
                  {teacherSlots.length
                    ? 'No timetable slot matches this quiz’s assigned class, subject, and period. Reopen the quiz created for the correct period or ask an administrator to verify its timetable assignment.'
                    : 'No current-year regular timetable periods were found for your teacher account. Ask the administrator to check the published timetable, teacher assignment, and current academic year.'}
                </Text>
              )}
              <Card withBorder radius="md" padding="sm">
                <Text fw={600}>Competition shortlist · {participantStudentIds.length} selected</Text>
                <Text size="xs" c="dimmed">
                  {students.filter((student) => participantStudentIds.includes(student._id))
                    .map((student) => `${student.firstName} ${student.middleName ? student.middleName + ' ' : ''}${student.lastName}`)
                    .join(', ') || 'No students selected yet.'}
                </Text>
              </Card>
            </Stack>
          ) : participantQuiz?.participationMode === 'individual' ? (
            <MultiSelect
              label="Add students to competition list"
              placeholder="Search by student name or admission number"
              searchable
              clearable
              data={students
                .filter((student) => {
                  const quizClass = typeof participantQuiz.classId === 'object' && participantQuiz.classId
                    ? participantQuiz.classId._id
                    : participantQuiz.classId;
                  if (!quizClass) return true;
                  return typeof student.currentClassId === 'string'
                    ? student.currentClassId === quizClass
                    : student.currentClassId?._id === quizClass;
                })
                .map((student) => ({
                  value: student._id,
                  label: `${student.firstName} ${student.middleName ? student.middleName + ' ' : ''}${student.lastName} · ${student.admissionNumber}`,
                }))}
              value={participantStudentIds}
              onChange={setParticipantStudentIds}
            />
          ) : null}
          {participantQuiz?.participationMode === 'house' && (
            <MultiSelect
              label="Participating houses"
              data={houses.map((house) => ({ value: house._id, label: house.name }))}
              value={participantHouseIds}
              onChange={setParticipantHouseIds}
            />
          )}
          {participantQuiz?.participationMode === 'team' && (
            <TextInput
              label="Team name"
              placeholder="Enter team name"
              value={participantTeamName}
              onChange={(event) => setParticipantTeamName(event.currentTarget.value)}
            />
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setParticipantQuiz(null)}>Cancel</Button>
            <Button onClick={() => void saveParticipants()}>Save participants</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={Boolean(previewSharedQuestion)} onClose={() => setPreviewSharedQuestion(null)} title="Shared question preview" size="lg" centered>
        {previewSharedQuestion && (
          <Stack gap="sm">
            <Group gap="xs">
              <Badge>{previewSharedQuestion.type.replace(/_/g, ' ')}</Badge>
              <Badge variant="light">{previewSharedQuestion.difficulty}</Badge>
              <Badge color="teal">Approved shared question</Badge>
            </Group>
            <Text fw={600}>{previewSharedQuestion.text}</Text>
            {previewSharedQuestion.textNepali && <Text>{previewSharedQuestion.textNepali}</Text>}
            {previewSharedQuestion.mediaUrl && (
              <Stack gap={4}>
                {previewSharedQuestion.mediaType === 'image' ? <img src={previewSharedQuestion.mediaUrl} alt="Question media" style={{ maxWidth: '100%', maxHeight: 260, objectFit: 'contain' }} /> : null}
                {previewSharedQuestion.mediaType === 'audio' ? <audio controls src={previewSharedQuestion.mediaUrl} /> : null}
                {previewSharedQuestion.mediaType === 'video' ? <video controls src={previewSharedQuestion.mediaUrl} style={{ maxWidth: '100%', maxHeight: 260 }} /> : null}
              </Stack>
            )}
            {previewSharedQuestion.options?.length ? (
              <Stack gap={5}>
                <Text size="sm" fw={600}>Options / विकल्प</Text>
                {previewSharedQuestion.options.map((option, index) => (
                  <Card key={index} padding="xs" withBorder>
                    <Group justify="space-between">
                      <Stack gap={2}><Text size="sm">{option.text}</Text>{option.textNepali && <Text size="sm" c="dimmed">{option.textNepali}</Text>}</Stack>
                      {option.isCorrect && <Badge color="green" leftSection={<IconCheck size={12} />}>Correct</Badge>}
                    </Group>
                  </Card>
                ))}
              </Stack>
            ) : (
              <Card padding="sm" withBorder>
                <Text size="xs" c="dimmed">Correct answer / सही उत्तर</Text>
                <Text>{previewSharedQuestion.correctAnswer || '—'}</Text>
                {previewSharedQuestion.correctAnswerNepali && <Text>{previewSharedQuestion.correctAnswerNepali}</Text>}
              </Card>
            )}
            {(previewSharedQuestion.explanation || previewSharedQuestion.explanationNepali) && (
              <Card padding="sm" withBorder>
                <Text size="sm" fw={600}>Explanation / व्याख्या</Text>
                {previewSharedQuestion.explanation && <Text size="sm">{previewSharedQuestion.explanation}</Text>}
                {previewSharedQuestion.explanationNepali && <Text size="sm">{previewSharedQuestion.explanationNepali}</Text>}
              </Card>
            )}
            <Group gap="xs">
              <Badge variant="light">Class {previewSharedQuestion.classLevel}</Badge>
              {previewSharedQuestion.category && <Badge variant="light">{previewSharedQuestion.category}</Badge>}
              {previewSharedQuestion.topic && <Badge variant="light">{previewSharedQuestion.topic}</Badge>}
              <Badge variant="light">{previewSharedQuestion.marks ?? 1} mark(s)</Badge>
              <Badge variant="light">Negative: {previewSharedQuestion.negativeMarks ?? 0}</Badge>
              {previewSharedQuestion.timeLimitSeconds && <Badge variant="light">{previewSharedQuestion.timeLimitSeconds}s</Badge>}
            </Group>
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setPreviewSharedQuestion(null)}>Close</Button>
              <Button onClick={() => {
                setSelectedQuestionIds((prev) => prev.includes(previewSharedQuestion._id) ? prev : [...prev, previewSharedQuestion._id]);
                setPreviewSharedQuestion(null);
              }}>
                {selectedQuestionIds.includes(previewSharedQuestion._id) ? 'Already selected' : 'Select question'}
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>

      <Modal opened={opened} onClose={() => setOpened(false)} title="Create quiz programme" size="lg" centered>
        <Stack gap="md">
          <Text fw={700}>1. Programme details</Text>
          <TextInput label="Title" required placeholder="e.g. Inter-house General Knowledge Quiz" value={title} onChange={(e) => setTitle(e.currentTarget.value)} />
          <Textarea label="Description" autosize minRows={2} value={description} onChange={(e) => setDescription(e.currentTarget.value)} />
          <Grid>
            <Grid.Col span={6}><Select label="Programme type" required disabled={user?.role === 'teacher'} value={programmeType} onChange={(v) => { if (!v) return; const next = v as QuizProgrammeType; setProgrammeType(next); setParticipationMode(next === 'class_house' ? 'house' : 'individual'); }} data={Object.entries(programmeLabels).filter(([value]) => user?.role === 'teacher' ? value === 'subject_classroom' : value !== 'subject_classroom').map(([value,label]) => ({value,label}))} /></Grid.Col>
            <Grid.Col span={6}><Select label="Participation mode" required value={participationMode} onChange={(v) => v && setParticipationMode(v as QuizParticipationMode)} data={[{value:'individual',label:'Individual students'},{value:'group',label:'Groups'},{value:'house',label:'Houses'}]} /></Grid.Col>
            <Grid.Col span={6}><NumberInput label="Number of rounds" min={1} max={30} value={noOfRounds} onChange={(v) => setNoOfRounds(Number(v)||1)} /></Grid.Col>
            {programmeType === 'subject_classroom' && <>
              {user?.role === 'teacher' ? (() => {
                const selectedSlot = selectedSlotIdx !== null ? teacherSlots[Number(selectedSlotIdx)] : undefined;
                const dayOptions = Array.from(new Set(teacherSlots.map((slot) => slot.dayOfWeek))).map((day) => ({
                  value: day, label: day.charAt(0).toUpperCase() + day.slice(1),
                }));
                const periodOptions = teacherSlots.map((slot, index) => ({ slot, index }))
                  .filter(({ slot }) => slot.dayOfWeek === selectedDay)
                  .sort((a, b) => a.slot.periodNumber - b.slot.periodNumber)
                  .map(({ slot, index }) => {
                    const duration = Math.max(0, (Number(slot.endTime.slice(0, 2)) * 60 + Number(slot.endTime.slice(3, 5)))
                      - (Number(slot.startTime.slice(0, 2)) * 60 + Number(slot.startTime.slice(3, 5))));
                    const duplicates = teacherSlots.filter((candidate) => candidate.dayOfWeek === slot.dayOfWeek && candidate.periodId === slot.periodId).length > 1;
                    const assignment = duplicates ? ` · ${slot.className} ${slot.section} · ${slot.subjectName}` : '';
                    return { value: String(index), label: `Period ${slot.periodNumber} · ${slot.startTime}–${slot.endTime} · ${duration} min${assignment}` };
                  });
                const duration = selectedSlot
                  ? Math.max(0, (Number(selectedSlot.endTime.slice(0, 2)) * 60 + Number(selectedSlot.endTime.slice(3, 5)))
                    - (Number(selectedSlot.startTime.slice(0, 2)) * 60 + Number(selectedSlot.startTime.slice(3, 5))))
                  : 0;
                return <>
                  <Grid.Col span={6}>
                    <Select label="Day" placeholder="Choose day" data={dayOptions} value={selectedDay}
                      onChange={(day) => {
                        setSelectedDay(day);
                        const first = teacherSlots.map((slot, index) => ({ slot, index }))
                          .filter(({ slot }) => slot.dayOfWeek === day)
                          .sort((a, b) => a.slot.periodNumber - b.slot.periodNumber)[0];
                        setSelectedSlotIdx(first ? String(first.index) : null);
                        if (first) { setSubject(first.slot.subjectName); setClassId(first.slot.classId); }
                      }} />
                  </Grid.Col>
                  <Grid.Col span={6}>
                    <Select label="Period" placeholder="Choose period" data={periodOptions}
                      value={selectedSlotIdx} disabled={!selectedDay || !periodOptions.length}
                      onChange={(value) => {
                        setSelectedSlotIdx(value);
                        const slot = value !== null ? teacherSlots[Number(value)] : undefined;
                        if (slot) { setSubject(slot.subjectName); setClassId(slot.classId); }
                      }} />
                  </Grid.Col>
                  <Grid.Col span={4}><NumberInput label="Time duration (minutes)" value={duration} readOnly hideControls /></Grid.Col>
                  <Grid.Col span={4}><TextInput label="Subject" value={selectedSlot?.subjectName || ''} readOnly /></Grid.Col>
                  <Grid.Col span={4}><TextInput label="Class & section" value={selectedSlot ? `${selectedSlot.className} ${selectedSlot.section}` : ''} readOnly /></Grid.Col>
                  {selectedSlot && <Grid.Col span={12}><Text size="xs" c="dimmed">Selected timetable: {selectedSlot.dayOfWeek} · Period {selectedSlot.periodNumber} · {selectedSlot.startTime}–{selectedSlot.endTime}</Text></Grid.Col>}
                  {!teacherSlots.length && <Grid.Col span={12}><Text size="xs" c="red">No published timetable assignments were found for the current academic year.</Text></Grid.Col>}
                </>;
              })() : <>
                <Grid.Col span={6}><TextInput label="Subject" value={subject} onChange={(e)=>setSubject(e.currentTarget.value)} /></Grid.Col>
                <Grid.Col span={6}><Select label="Class & section" searchable clearable data={classes.map((c)=>({value:c._id,label:`${c.className} ${c.section}`}))} value={classId} onChange={setClassId} /></Grid.Col>
              </>}
              {user?.role === 'teacher' ? (
                <Grid.Col span={12}>
                  <Stack gap="sm">
                    <Group justify="space-between" align="center">
                      <div>
                        <Text fw={600}>National curriculum topics</Text>
                        <Text size="xs" c="dimmed">Class {activeTeacherSlot?.className} · {activeTeacherSlot?.subjectName}. Select topics under the relevant unit and lesson.</Text>
                      </div>
                      <Badge variant="light">{topicsText.length} selected</Badge>
                    </Group>
                    {loadingSubjectTopics ? <Text size="sm" c="dimmed">Loading units, lessons and topics…</Text>
                    : curriculum.units.length ? (() => {
                      const selectedUnits = curriculum.units.filter((unit) => selectedCurriculumUnits.includes(unit.code));
                      const availableLessons = curriculum.lessons.filter((lesson) => selectedCurriculumUnits.includes(lesson.unitCode || ''));
                      const selectedLessons = availableLessons.filter((lesson) => selectedCurriculumLessons.includes(lesson.code));
                      const selectedTopicIds = new Set([
                        ...curriculum.topics.filter((topic) => selectedCurriculumUnits.includes(curriculum.lessons.find((lesson) => lesson.code === topic.lessonCode)?.unitCode || '')).map((topic) => topic._id),
                        ...curriculum.topics.filter((topic) => selectedCurriculumLessons.includes(topic.lessonCode || '')).map((topic) => topic._id),
                      ]);
                      const addTopicIds = (ids: string[]) => setTopicsText((current) => Array.from(new Set([...current, ...ids])));
                      const removeTopicIds = (ids: string[]) => setTopicsText((current) => current.filter((id) => !ids.includes(id)));
                      return <>
                        <MultiSelect
                          label="Select units"
                          placeholder="Choose one or more units"
                          searchable
                          clearable
                          data={curriculum.units.map((unit) => ({ value: unit.code, label: `Unit ${unit.order}. ${unit.title}${unit.titleNe ? ` · ${unit.titleNe}` : ''}` }))}
                          value={selectedCurriculumUnits}
                          onChange={(values) => {
                            const removed = selectedCurriculumUnits.filter((code) => !values.includes(code));
                            const removedLessonCodes = curriculum.lessons.filter((lesson) => removed.includes(lesson.unitCode || '')).map((lesson) => lesson.code);
                            const removedTopicIds = curriculum.topics.filter((topic) => removed.includes(curriculum.lessons.find((lesson) => lesson.code === topic.lessonCode)?.unitCode || '')).map((topic) => topic._id);
                            setSelectedCurriculumUnits(values);
                            setSelectedCurriculumLessons((current) => current.filter((code) => !removedLessonCodes.includes(code)));
                            removeTopicIds(removedTopicIds);
                            const added = values.filter((code) => !selectedCurriculumUnits.includes(code));
                            const addedTopicIds = curriculum.topics.filter((topic) => added.includes(curriculum.lessons.find((lesson) => lesson.code === topic.lessonCode)?.unitCode || '')).map((topic) => topic._id);
                            addTopicIds(addedTopicIds);
                          }}
                        />
                        <MultiSelect
                          label="Select lessons"
                          placeholder={selectedCurriculumUnits.length ? "Choose one or more lessons" : "Select units first"}
                          searchable
                          clearable
                          disabled={!selectedCurriculumUnits.length}
                          data={availableLessons.map((lesson) => ({ value: lesson.code, label: `${lesson.title}${lesson.titleNe ? ` · ${lesson.titleNe}` : ''}` }))}
                          value={selectedCurriculumLessons}
                          onChange={(values) => {
                            const removed = selectedCurriculumLessons.filter((code) => !values.includes(code));
                            const added = values.filter((code) => !selectedCurriculumLessons.includes(code));
                            removeTopicIds(curriculum.topics.filter((topic) => removed.includes(topic.lessonCode || '')).map((topic) => topic._id));
                            addTopicIds(curriculum.topics.filter((topic) => added.includes(topic.lessonCode || '')).map((topic) => topic._id));
                            setSelectedCurriculumLessons(values);
                          }}
                        />
                        {(selectedUnits.length > 0 || selectedLessons.length > 0) && <Paper withBorder radius="md" p="sm">
                          <Text fw={700} size="sm" mb="xs">Selected units and lessons</Text>
                          <Stack gap="xs">
                            {selectedUnits.map((unit) => <Box key={unit.code}>
                              <Group justify="space-between" wrap="nowrap">
                                <Text size="sm" fw={600}>Unit {unit.order}. {unit.title}{unit.titleNe ? ` · ${unit.titleNe}` : ''}</Text>
                                <Button size="compact-xs" variant="subtle" color="red" onClick={() => {
                                  setSelectedCurriculumUnits((current) => current.filter((code) => code !== unit.code));
                                  const lessonCodes = curriculum.lessons.filter((lesson) => lesson.unitCode === unit.code).map((lesson) => lesson.code);
                                  setSelectedCurriculumLessons((current) => current.filter((code) => !lessonCodes.includes(code)));
                                  removeTopicIds(curriculum.topics.filter((topic) => lessonCodes.includes(topic.lessonCode || '')).map((topic) => topic._id));
                                }}>Remove</Button>
                              </Group>
                              <Text size="xs" c="dimmed">{unit.source || 'Curriculum'} · {curriculum.lessons.filter((lesson) => lesson.unitCode === unit.code).length} lessons</Text>
                            </Box>)}
                            {selectedLessons.map((lesson) => <Group key={lesson.code} justify="space-between" wrap="nowrap" pl="md">
                              <Text size="sm">{lesson.title}{lesson.titleNe ? ` · ${lesson.titleNe}` : ''}</Text>
                              <Button size="compact-xs" variant="subtle" color="red" onClick={() => {
                                setSelectedCurriculumLessons((current) => current.filter((code) => code !== lesson.code));
                                removeTopicIds(curriculum.topics.filter((topic) => topic.lessonCode === lesson.code).map((topic) => topic._id));
                              }}>Remove</Button>
                            </Group>)}
                          </Stack>
                        </Paper>}
                        <Text size="xs" c="dimmed">{selectedTopicIds.size} curriculum topics covered by selected units/lessons · {topicsText.length} topics selected in total</Text>
                      </>;
                    })() : <Alert color="yellow" variant="light">No national curriculum units were found for this class and subject. Check the Curriculum Library records.</Alert>}
                  </Stack>
                </Grid.Col>
              ) : (
                <Grid.Col span={12}>
                  <MultiSelect
                    label="Topics"
                    placeholder="Enter or select multiple topics"
                    data={[]}
                    value={topicsText}
                    onChange={setTopicsText}
                    searchable
                    clearable
                    creatable
                    getCreateLabel={(query) => `+ Add "${query}"`}
                    onCreate={(query) => {
                      const value = query.trim();
                      return value;
                    }}
                  />
                </Grid.Col>
              )}
              <Grid.Col span={6}><Select label="Difficulty" value={difficulty} onChange={(v)=>v&&setDifficulty(v as typeof difficulty)} data={['easy','medium','hard','mixed'].map((v)=>({value:v,label:v.toUpperCase()}))} /></Grid.Col>
              <Grid.Col span={6}><Select label="Purpose" value={quizPurpose} onChange={(v)=>{if(v){setQuizPurpose(v as 'subject'|'gk_growth');if(v==='gk_growth')setQuestionSource('independent_gk');}}} data={[{value:'subject',label:'Subject quiz'},{value:'gk_growth',label:'GK Growth'}]} /></Grid.Col>
              <Grid.Col span={6}><NumberInput label="Number of students" min={1} max={10000} value={participantCount} onChange={(v)=>setParticipantCount(Number(v)||1)} /></Grid.Col>
            </>}
            {programmeType !== 'subject_classroom' && <>
              <Grid.Col span={12}><TextInput label="Competition category" placeholder="General Knowledge, Science, Sports..." value={category} onChange={(e)=>setCategory(e.currentTarget.value)} /></Grid.Col>
              <Grid.Col span={6}><NumberInput label={participationMode==='individual'?'Number of students':'Number of groups / houses'} min={1} max={1000} value={participationMode==='individual'?participantCount:groupCount} onChange={(v)=>participationMode==='individual'?setParticipantCount(Number(v)||1):setGroupCount(Number(v)||1)} /></Grid.Col>
              {participationMode!=='individual' && <Grid.Col span={6}><NumberInput label="Members in each group / house" min={1} max={100} value={membersPerGroup} onChange={(v)=>setMembersPerGroup(Number(v)||1)} /></Grid.Col>}
            </>}
          </Grid>
          <Card withBorder radius="md" padding="sm">
            <Text fw={700} size="sm" mb="xs">2. Question plan (questions are selected later)</Text>
            <Text size="sm">Planned questions per round: <b>{(participationMode==='individual'?participantCount:groupCount)+extraQuestionsPerRound}</b></Text>
            <Text size="xs" c="dimmed">One question per student/group/house plus {extraQuestionsPerRound} reserve questions. Across {noOfRounds} rounds: {((participationMode==='individual'?participantCount:groupCount)+extraQuestionsPerRound)*noOfRounds} questions.</Text>
          </Card>
          <Divider />
          <Text fw={700}>3. Final round setup</Text>
          <Select
            label="Final round selection"
            description="Choose whether this programme goes directly to the final or has a written selection round first."
            value={finalRoundSetup}
            onChange={(value) => setFinalRoundSetup((value || 'direct_final') as 'direct_final' | 'selection_then_final')}
            data={[
              { value: 'direct_final', label: 'Direct final round' },
              { value: 'selection_then_final', label: 'With selection round, then final' },
            ]}
          />
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            {finalRoundSetup === 'selection_then_final' && <Stack gap={4}>
              <Text size="sm" fw={600}>Selection day</Text>
              <Button variant="default" leftSection={<IconChevronDown size={14} />} onClick={() => setDatePickerTarget('selection')}>{selectionDate ? formatNepaliDate(selectionDate) : 'Choose selection date'}</Button>
            </Stack>}
            <Stack gap={4}>
              <Text size="sm" fw={600}>Final competition day</Text>
              <Button variant="default" leftSection={<IconChevronDown size={14} />} onClick={() => setDatePickerTarget('final')}>{finalCompetitionDate ? formatNepaliDate(finalCompetitionDate) : 'Choose final date'}</Button>
            </Stack>
          </SimpleGrid>
          <Modal opened={datePickerTarget !== null} onClose={() => setDatePickerTarget(null)} title={datePickerTarget === 'selection' ? 'Choose selection day' : 'Choose final competition day'} centered size="sm">
            {datePickerTarget === 'selection' && <NepaliDatePicker label="Selection day" value={selectionDate ? new Date(`${selectionDate}T12:00:00`) : null} onChange={(value) => { setSelectionDate(value ? toLocalDateInputValue(value) : ''); setDatePickerTarget(null); }} />}
            {datePickerTarget === 'final' && <NepaliDatePicker label="Final competition day" value={finalCompetitionDate ? new Date(`${finalCompetitionDate}T12:00:00`) : null} minDate={finalRoundSetup === 'selection_then_final' && selectionDate ? new Date(`${selectionDate}T12:00:00`) : undefined} onChange={(value) => { setFinalCompetitionDate(value ? toLocalDateInputValue(value) : ''); setDatePickerTarget(null); }} />}
          </Modal>
          <Divider />
          <Text fw={700}>4. Scoring and timing</Text>
          <Grid>
            <Grid.Col span={6}><NumberInput label="Regular question marks" min={0} max={1000} value={correctPoints} onChange={(v)=>setCorrectPoints(Number(v)||0)} /></Grid.Col>
            <Grid.Col span={6}><NumberInput label="Pass question marks" min={0} max={1000} value={passPoints} onChange={(v)=>setPassPoints(Number(v)||0)} /></Grid.Col>
            <Grid.Col span={6}><NumberInput label="Regular question time (seconds)" min={5} max={3600} value={regularQuestionSeconds} onChange={(v)=>setRegularQuestionSeconds(Number(v)||30)} /></Grid.Col>
            <Grid.Col span={6}><NumberInput label="Pass question time (seconds)" min={5} max={3600} value={passQuestionSeconds} onChange={(v)=>setPassQuestionSeconds(Number(v)||20)} /></Grid.Col>
            <Grid.Col span={6}><NumberInput label="Audience answer time (seconds)" min={5} max={3600} value={audienceAnswerSeconds} onChange={(v)=>setAudienceAnswerSeconds(Number(v)||20)} /> </Grid.Col>
          </Grid>
          <Group justify="flex-end"><Button variant="default" onClick={()=>setOpened(false)}>Cancel</Button><Button loading={saving} onClick={()=>void createQuiz()}>Create programme</Button></Group>
        </Stack>
      </Modal>

      <Modal
        opened={roundModalOpened}
        onClose={() => { if (!roundSaving) setRoundModalOpened(false); }}
        title={roundProgramme ? `Rounds · ${roundProgramme.title}` : 'Quiz rounds'}
        size="lg"
      >
        <Stack>
          <Text size="sm" c="dimmed">
            Round rules are stored in the Quiz module, independently of shared event metadata.
          </Text>
          <Text fw={700}>Round setup · {programmeRounds.length}/{roundProgramme?.noOfRounds ?? 1} configured</Text>
          <Text size="xs" c="dimmed">Each round gets its own round type, default rules and timing. Select a template for each slot, then edit any round manually.</Text>
          <Stack gap="xs">
            {Array.from({ length: Math.max(1, roundProgramme?.noOfRounds ?? 1) }, (_, index) => {
              const slot = index + 1;
              const round = programmeRounds.find((item) => item.order === slot);
              const draft = roundDrafts[slot];
              return (
                <Card key={slot} withBorder padding="sm">
                  {round ? (
                    <Group justify="space-between" align="center">
                      <Stack gap={2}>
                        <Text fw={600} size="sm">{slot}. {round.name}</Text>
                        <Text size="xs" c="dimmed">{round.format.replaceAll('_', ' ')} · {(round.questionFormat ?? 'mixed').replaceAll('_', ' ')} · {(round.answerMode ?? 'direct').replaceAll('_', ' ')} · {round.questionCount} questions · {round.timeLimitSeconds}s</Text>
                        <Text size="xs" c="dimmed">{round.templateRules?.join(' · ') || 'Custom round rules'}</Text>
                      </Stack>
                      <Button size="xs" variant="light" onClick={() => {
                        setEditingRoundId(round._id);
                        setNewRoundName(round.name);
                        setNewRoundRulesText((round.templateRules ?? []).join('\\n'));
                        setSelectedRoundTemplateCode(round.templateCode ?? null);
                        setNewRoundFormat(round.format);
                        setNewRoundQuestionFormat(round.questionFormat ?? 'mixed');
                        setNewRoundAnswerMode(round.answerMode ?? 'direct');
                        setNewRoundQuestionCount(round.questionCount);
                        setNewRoundQualificationMarks(round.qualificationMarks ?? 0);
                        setNewRoundTimeLimit(round.timeLimitSeconds);
                        setNewRoundCorrectPoints(round.correctPoints);
                        setNewRoundWrongPenalty(round.wrongPenalty ?? 0);
                        setNewRoundNegativeMarking(round.negativeMarkingEnabled ?? false);
                        setNewRoundTimeBonus(round.timeBonusPoints ?? 0);
                        setNewRoundAllowSteal(round.allowSteal ?? false);
                        setNewRoundAllowPass(round.allowPass ?? false);
                        setNewRoundPassPoints(round.passPoints ?? 5);
                        setNewRoundMaxPasses(round.maxPassesPerQuestion ?? 0);
                        setNewRoundAudienceFallback(round.allowAudienceFallback ?? false);
                        setNewRoundAudienceSeconds(round.audienceAnswerSeconds ?? 20);
                        setNewRoundAudiencePoints(round.audiencePoints ?? 0);
                        setNewRoundRotation(round.rotationType);
                        const linkedQuestionQuizId = typeof round.questionQuizId === 'object' ? round.questionQuizId?._id ?? null : round.questionQuizId ?? null;
                        setNewRoundQuestionQuizId(linkedQuestionQuizId);
                        setNewRoundQuestionIds(round.questionIds ?? []);
                        void loadRoundQuestionOptions(linkedQuestionQuizId);
                      }}>Edit rules & settings</Button>
                      <Button size="xs" color="red" variant="subtle" leftSection={<IconTrash size={13} />} disabled={round.status === 'live' || round.status === 'completed'} onClick={async () => {
                        if (!window.confirm(`Remove Round ${round.order} — ${round.name}? You can select a different round type afterwards.`)) return;
                        try {
                          await api.delete(`/quiz/quizzes/${roundProgramme?._id}/rounds/${round._id}`);
                          setProgrammeRounds((current) => current.filter((item) => item._id !== round._id).map((item, index) => ({ ...item, order: index + 1 })));
                          notifications.show({ title: 'Round removed', message: 'Choose a new round type for this slot.', color: 'green' });
                        } catch (error) {
                          notifications.show({ title: 'Could not remove round', message: errMsg(error), color: 'red' });
                        }
                      }}>Remove</Button>
                    </Group>
                  ) : (
                    <Stack gap="xs">
                      <Text fw={600} size="sm">Round {slot}</Text>
                      <Select label="Choose round type" searchable clearable placeholder="Select a seeded round type" data={roundTemplates.map((template) => ({ value: template.code, label: template.name }))} value={draft?.templateCode ?? null} onChange={(value) => chooseRoundTemplate(slot, value)} />
                      {draft && <>
                        <TextInput label="Round name" value={draft.name} onChange={(event) => updateRoundDraft(slot, { name: event.currentTarget.value })} />
                        <Textarea label="Rules (one per line)" minRows={2} autosize value={draft.rules.join('\\n')} onChange={(event) => updateRoundDraft(slot, { rules: event.currentTarget.value.split('\\n') })} />
                        <SimpleGrid cols={2}>
                          <Select label="Question format" value={draft.questionFormat} onChange={(value) => value && updateRoundDraft(slot, { questionFormat: value as RoundQuestionFormat })} data={['mixed','mcq','single_choice','true_false','fill_blank','short_answer','written','matching','multiple_select','numerical','image','audio','video','puzzle'].map((value) => ({ value, label: value.replaceAll('_',' ') }))} />
                          <Select label="Answer mode" value={draft.answerMode} onChange={(value) => value && updateRoundDraft(slot, { answerMode: value as RoundAnswerMode })} data={['direct','direct_answer','mcq_selection','oral_direct','written','buzzer','early_buzzer','written_submission','simultaneous','rapid_fire','relay','captain_only','team_consensus','audience_vote'].map((value) => ({ value, label: value.replaceAll('_',' ') }))} />
                        </SimpleGrid>
                        <SimpleGrid cols={3}>
                          <NumberInput label="Questions" min={1} max={100} value={draft.questionCount} onChange={(value) => updateRoundDraft(slot, { questionCount: Number(value) || 1 })} />
                          <NumberInput label="Time (seconds)" min={1} max={3600} value={draft.timeLimitSeconds} onChange={(value) => updateRoundDraft(slot, { timeLimitSeconds: Number(value) || 1 })} />
                          <NumberInput label="Correct points" min={0} max={1000} value={draft.correctPoints} onChange={(value) => updateRoundDraft(slot, { correctPoints: Number(value) || 0 })} />
                          <NumberInput label="Pass points" min={0} max={1000} value={draft.passPoints} onChange={(value) => updateRoundDraft(slot, { passPoints: Number(value) || 0 })} />
                        </SimpleGrid>
                      </>}
                    </Stack>
                  )}
                </Card>
              );
            })}
          </Stack>
          {Object.keys(roundDrafts).length > 0 && <>
            <Checkbox checked={saveRoundDefaultsGlobally} onChange={(event) => setSaveRoundDefaultsGlobally(event.currentTarget.checked)} label="Save these edited values as shared defaults for all future competitions" />
            <Group justify="flex-end">
              <Button loading={roundSaving} disabled={Object.keys(roundDrafts).length !== Math.max(0, (roundProgramme?.noOfRounds ?? 1) - programmeRounds.length)} onClick={() => void saveAllRoundDrafts()}>Save all rounds</Button>
            </Group>
          </>}
          {editingRoundId && <>
          <Divider />
          <Title order={5}>Edit round settings</Title>

          {selectedRoundTemplateCode && (() => {
            const template = roundTemplates.find((item) => item.code === selectedRoundTemplateCode);
            return template ? (
              <Card withBorder padding="sm" radius="md">
                <Stack gap={6}>
                  <Text fw={600} size="sm">{template.name}</Text>
                  {template.nameNe && <Text size="sm" c="dimmed">{template.nameNe}</Text>}
                  {template.description && <Text size="sm">{template.description}</Text>}
                  {template.instructions && <Text size="sm" c="dimmed">{template.instructions}</Text>}
                  {(template.rules ?? []).map((rule, index) => <Text size="sm" key={index}>• {rule}</Text>)}
                  {(template.rulesNe ?? []).map((rule, index) => <Text size="sm" c="dimmed" key={`ne-${index}`}>• {rule}</Text>)}
                  {template.answerMode && <Badge variant="light">Answer: {template.answerMode.replaceAll('_', ' ')}</Badge>}
                </Stack>
              </Card>
            ) : null;
          })()}
          <TextInput label="Round name" value={newRoundName} onChange={(event) => setNewRoundName(event.currentTarget.value)} placeholder="e.g. Rapid Fire" />
          <Textarea label="Round rules and instructions" description="One rule per line. These rules are saved separately for this round and can be edited at any time." minRows={3} autosize value={newRoundRulesText} onChange={(event) => setNewRoundRulesText(event.currentTarget.value)} />
          <Select label="Round format" searchable data={roundFormatOptions} value={newRoundFormat} onChange={(value) => value && setNewRoundFormat(value)} />
          <SimpleGrid cols={2}>
            <Select label="Question format" searchable value={newRoundQuestionFormat} onChange={(value) => value && setNewRoundQuestionFormat(value as RoundQuestionFormat)} data={['mixed','mcq','single_choice','true_false','fill_blank','short_answer','written','matching','multiple_select','numerical','image','audio','video','puzzle'].map((value) => ({value,label:value.replaceAll('_',' ')}))} />
            <Select label="Answer mode" searchable value={newRoundAnswerMode} onChange={(value) => value && setNewRoundAnswerMode(value as RoundAnswerMode)} data={['direct','direct_answer','mcq_selection','oral_direct','written','buzzer','early_buzzer','written_submission','simultaneous','rapid_fire','relay','captain_only','team_consensus','audience_vote'].map((value) => ({value,label:value.replaceAll('_',' ')}))} />
          </SimpleGrid>
          <Select
            label="Question set for this round"
            description="Choose a quiz whose saved question list should be used by this round. Leave empty to use the programme quiz question set."
            searchable
            clearable
            value={newRoundQuestionQuizId}
            onChange={(value) => {
              setNewRoundQuestionQuizId(value);
              setNewRoundQuestionIds([]);
              void loadRoundQuestionOptions(value);
            }}
            data={quizzes
              .filter((quiz) => quiz._id !== roundProgramme?._id)
              .map((quiz) => ({ value: quiz._id, label: quiz.title }))}
          />
          <MultiSelect
            label="Questions assigned to this round"
            description="Select specific questions from the chosen set. Leave empty to use the first questions up to the question count."
            searchable
            clearable
            data={roundQuestionOptions}
            value={newRoundQuestionIds}
            onChange={setNewRoundQuestionIds}
            disabled={roundQuestionLoading || roundQuestionOptions.length === 0}
            nothingFoundMessage={roundQuestionLoading ? 'Loading questions…' : 'No questions available'}
            maxDropdownHeight={240}
          />
          <SimpleGrid cols={2}>
            <NumberInput label="Question count" min={0} max={200} value={newRoundQuestionCount} onChange={(value) => setNewRoundQuestionCount(Number(value) || 0)} />
            <NumberInput label="Qualification marks (0 = none)" min={0} max={10000} value={newRoundQualificationMarks} onChange={(value) => setNewRoundQualificationMarks(Number(value) || 0)} />
            <NumberInput label="Seconds per question" min={1} max={3600} value={newRoundTimeLimit} onChange={(value) => setNewRoundTimeLimit(Number(value) || 30)} />
            <NumberInput label="Correct answer points" min={0} max={1000} value={newRoundCorrectPoints} onChange={(value) => setNewRoundCorrectPoints(Number(value) || 0)} />
            <NumberInput label="Time bonus points" min={0} max={1000} value={newRoundTimeBonus} onChange={(value) => setNewRoundTimeBonus(Number(value) || 0)} />
            <NumberInput label="Wrong-answer penalty" min={0} max={1000} value={newRoundWrongPenalty} disabled={!newRoundNegativeMarking} onChange={(value) => setNewRoundWrongPenalty(Number(value) || 0)} />
            <NumberInput label="Pass points" min={0} max={1000} value={newRoundPassPoints} onChange={(value) => setNewRoundPassPoints(Number(value) || 0)} />
            <NumberInput label="Maximum passes per question (0 = unlimited)" min={0} max={50} value={newRoundMaxPasses} onChange={(value) => setNewRoundMaxPasses(Number(value) || 0)} />
          </SimpleGrid>
          <Switch label="Enable negative marking" checked={newRoundNegativeMarking} onChange={(event) => { setNewRoundNegativeMarking(event.currentTarget.checked); if (!event.currentTarget.checked) setNewRoundWrongPenalty(0); }} />
          <Switch label="Allow passing to another team" checked={newRoundAllowPass} onChange={(event) => { setNewRoundAllowPass(event.currentTarget.checked); if (!event.currentTarget.checked) setNewRoundAllowSteal(false); }} />
          {newRoundAllowPass && (
            <Switch label="Allow other teams to steal after a pass" checked={newRoundAllowSteal} onChange={(event) => setNewRoundAllowSteal(event.currentTarget.checked)} />
          )}
          {newRoundAllowPass && <Switch label="Send to audience after a full unanswered pass cycle" description="The audience gets the question only after every eligible contestant has had an opportunity and nobody answers correctly." checked={newRoundAudienceFallback} onChange={(event) => setNewRoundAudienceFallback(event.currentTarget.checked)} />}
          {newRoundAllowPass && newRoundAudienceFallback && <SimpleGrid cols={2}><NumberInput label="Audience answer time (seconds)" min={1} max={3600} value={newRoundAudienceSeconds} onChange={(value) => setNewRoundAudienceSeconds(Number(value) || 20)} /><NumberInput label="Audience points" min={0} max={1000} value={newRoundAudiencePoints} onChange={(value) => setNewRoundAudiencePoints(Number(value) || 0)} /></SimpleGrid>}
          {newRoundAllowPass && (
            <Select
              label="Pass direction"
              value={newRoundRotation}
              onChange={(value) => setNewRoundRotation((value || 'unidirectional') as 'unidirectional' | 'bidirectional')}
              data={[{ value: 'unidirectional', label: 'One-way (unidirectional)' }, { value: 'bidirectional', label: 'Two-way (bidirectional)' }]}
            />
          )}
          <Checkbox checked={saveRoundDefaultsGlobally} onChange={(event) => setSaveRoundDefaultsGlobally(event.currentTarget.checked)} label="Also update this round type's shared defaults for future competitions" disabled={!selectedRoundTemplateCode} />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => { setEditingRoundId(null); setSaveRoundDefaultsGlobally(false); }}>Cancel editing</Button>
            <Button variant="default" onClick={() => {
              setEditingRoundId(null);
              setNewRoundName('');
              setNewRoundRulesText('');
              setSelectedRoundTemplateCode(null);
              setNewRoundFormat('standard_qa');
              setNewRoundQuestionFormat('mixed');
              setNewRoundAnswerMode('direct');
              setNewRoundQuestionCount(10);
              setNewRoundQualificationMarks(0);
              setNewRoundTimeLimit(30);
              setNewRoundCorrectPoints(10);
              setNewRoundWrongPenalty(0);
              setNewRoundNegativeMarking(false);
              setNewRoundTimeBonus(0);
              setNewRoundAllowSteal(false);
              setNewRoundAllowPass(false);
              setNewRoundPassPoints(5);
              setNewRoundMaxPasses(0);
              setNewRoundAudienceFallback(false);
              setNewRoundAudienceSeconds(20);
              setNewRoundAudiencePoints(0);
              setNewRoundRotation('unidirectional');
              setNewRoundQuestionQuizId(null);
              setNewRoundQuestionIds([]);
              void loadRoundQuestionOptions(null);
            }}>Reset</Button>
            <Button loading={roundSaving} onClick={() => void createProgrammeRound()}>{editingRoundId ? 'Save changes' : 'Add round'}</Button>
          </Group>

          </>}        </Stack>
      </Modal>
    </Stack>
  );
}
