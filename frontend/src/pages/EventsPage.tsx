import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  Badge,
  Button,
  Card,
  Divider,
  Grid,
  Group,
  Modal,
  MultiSelect,
  Paper,
  NumberInput,
  Select,
  SegmentedControl,
  SimpleGrid,
  Tabs,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import { NepaliDateTimePicker } from '../components/NepaliDateTimePicker';
import { formatNepaliDateTime } from '../lib/calendarDates';
import { IconCalendarEvent, IconPlus, IconTrophy } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import api from '../lib/api';
import { useAuth } from '../lib/useAuth';

type Participant = {
  name: string;
  type: string;
  studentId?: string;
  className?: string;
  section?: string;
  score: number;
  selectionScore: number;
  selectionScoreRecorded?: boolean;
  status: string;
  groupNumber?: number;
  isCaptain?: boolean;
  isViceCaptain?: boolean;
  houseId?: { _id: string; name: string; color: string } | string;
  recommendedBy?: { displayName?: string; username?: string } | string;
};
type HouseChoice = { _id: string; name: string; color: string; coordinatorId?: string | { _id: string } | null };
type CompetitionGroupChoice = { _id: string; name: string; code?: string; maxMembers: number; isActive?: boolean; eventId?: string };
type RosterStudent = {
  _id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  admissionNumber: string;
  currentClassId?: { className: string; section: string } | string | null;
};
type RosterClass = {
  _id: string;
  className: string;
  section: string;
  academicYear: string;
  classTeacherId?: string | { _id: string } | null;
};
type StaffUser = { _id: string; displayName?: string; username?: string; role: string };
type SubjectChoice = { _id: string; name: string; code: string; isActive?: boolean };
type Round = {
  name: string;
  status: string;
  format?: string;
  questionFormat?: string;
  answerMode?: string;
  questionCategoryMode?: 'category_based' | 'mixed';
  questionCategories?: string[];
  questionTopics?: string[];
  teamMechanics?: string[];
  timeLimitSeconds?: number;
  correctPoints?: number;
  wrongPenalty?: number;
  timeBonusPoints?: number;
  negativeMarkingEnabled?: boolean;
  allowPass?: boolean;
  rotationType?: 'unidirectional' | 'bidirectional';
  passPoints?: number;
  noPassPoints?: number;
  allowSteal?: boolean;
  maxAttempts?: number;
  questionCount?: number;
  scheduledAt?: string;
  quizId?: string;
};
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
type QuizEvent = {
  _id: string;
  name: string;
  description?: string;
  type: string;
  scope: 'period' | 'subject' | 'class' | 'level' | 'category' | 'school';
  participationMode: 'individual' | 'group' | 'house';
  classIds?: Array<string | { _id: string }>;
  subjectIds?: string[];
  houseIds?: Array<string | { _id: string; name: string; color?: string }>;
  groupIds?: Array<string | { _id: string; name: string; maxMembers?: number }>;
  configureGroupsLater?: boolean;
  levelRange?: string;
  subject: string;
  classRange: string;
  competitionCategory?: string;
  competitionCategories?: string[];
  rotationType?: 'unidirectional' | 'bidirectional';
  timetableSlot?: TeacherSlot;
  difficulty: string;
  questionCount: number;
  scheduledAt: string;
  competitionPath: 'direct_final' | 'with_selection';
  selectionScheduledAt?: string;
  selectionQuizId?: string;
  selectionQuestionCount?: number;
  selectionDurationMinutes?: number;
  selectionTotalMarks?: number;
  selectionPassMarks?: number;
  selectionMethod?: 'overall_rank' | 'section_quota' | 'within_house';
  status: string;
  capacity: number;
  groupCount: number;
  membersPerGroup: number;
  membersPerHouse?: number;
  applicationsOpen: boolean;
  qualificationConfirmed?: boolean;
  organizerIds?: Array<StaffUser | string>;
  participants: Participant[];
  rounds: Round[];
};
type EventForm = Pick<
  QuizEvent,
  'name' | 'description' | 'type' | 'scope' | 'participationMode' | 'subject' | 'classRange' | 'difficulty' | 'questionCount' | 'groupCount' | 'membersPerGroup' | 'membersPerHouse' | 'capacity' | 'competitionCategory' | 'competitionCategories'
> & {
  competitionPath: 'direct_final' | 'with_selection';
  scheduledAt: Date | string | null;
  selectionScheduledAt: Date | string | null;
  selectionQuestionCount: number;
  selectionDurationMinutes: number;
  selectionTotalMarks: number;
  selectionPassMarks: number;
  selectionMethod: 'overall_rank' | 'section_quota' | 'within_house';
  timetableSlot: TeacherSlot | null;
  organizerIds: string[];
  houseIds: string[];
  groupIds: string[];
  configureGroupsLater: boolean;
  classIds: string[];
  subjectIds: string[];
  levelRange: string;
  competitionCategory: string;
  competitionCategories: string[];
};

type RoundForm = {
  name: string;
  format: string;
  questionFormat: string;
  answerMode: string;
  teamMechanics: string[];
  timeLimitSeconds: number;
  correctPoints: number;
  wrongPenalty: number;
  timeBonusPoints: number;
  negativeMarkingEnabled: boolean;
  allowPass: boolean;
  rotationType: 'unidirectional' | 'bidirectional';
  passPoints: number;
  noPassPoints: number;
  allowSteal: boolean;
  maxAttempts: number;
  questionCount: number;
  questionCategoryMode: 'category_based' | 'mixed';
  questionCategories: string[];
  questionTopics: string[];
};
const blankRound: RoundForm = {
  name: '',
  format: 'standard_qa',
  questionFormat: 'mixed',
  answerMode: 'direct',
  teamMechanics: [],
  timeLimitSeconds: 30,
  correctPoints: 10,
  wrongPenalty: 0,
  timeBonusPoints: 0,
  negativeMarkingEnabled: false,
  allowPass: false,
  rotationType: 'unidirectional',
  passPoints: 5,
  noPassPoints: 0,
  allowSteal: false,
  maxAttempts: 1,
  questionCount: 10,
  questionCategoryMode: 'mixed',
  questionCategories: [],
  questionTopics: [],
};

const roundFormatOptions = 'standard_qa,direct_answer,mcq,written,true_false,fill_blank,one_word,matching,multiple_select,odd_one_out,complete_statement,question_chain,buzzer,early_buzzer,rapid_fire,fastest_finger,lightning,knockout_buzzer,head_to_head,sudden_death,continuous_buzzer,pass,bounce_back,steal,team_discussion,captain_only,individual_representative,relay,challenge_answer,team_consensus,picture,map,audio,video,logo,silhouette,zoom_in,picture_connect,quote_completion,video_observation,what_happens_next,spot_difference,emoji_symbol,connect,mystery_person,mystery_place,who_am_i,riddle,pattern,number_puzzle,logical_reasoning,sequence,code_breaking,anagram,word_association,missing_link,category_choice,subject_specialist,general_knowledge,current_affairs,geography,history,science,mathematics,technology,sports,literature_language,culture_heritage,local_knowledge,wager,double_or_nothing,jackpot,mystery_points,auction,power_up,lifeline,risk_reward,closest_answer,ranking,confidence,audience_poll,ask_audience,audience_challenge,team_vs_audience,live_online,qr_code,multiplayer,jeopardy_style,survey_top_answers,millionaire_ladder,treasure_hunt,escape_room,question_grid,progressive_clue,reverse_quiz,peer_question,practical_experiment,debate_defend,memory'
  .split(',')
  .map((value) => ({ value, label: pretty(value) }));
const questionFormatOptions = ['mixed', 'mcq', 'single_choice', 'true_false', 'fill_blank', 'short_answer', 'written', 'matching', 'multiple_select', 'numerical', 'image', 'audio', 'video', 'puzzle']
  .map((value) => ({ value, label: pretty(value) }));
const answerModeOptions = ['direct', 'direct_answer', 'mcq_selection', 'oral_direct', 'written', 'buzzer', 'early_buzzer', 'written_submission', 'simultaneous', 'rapid_fire', 'relay', 'captain_only', 'team_consensus', 'audience_vote']
  .map((value) => ({ value, label: pretty(value) }));
const teamMechanicOptions = ['pass', 'bounce_back', 'steal', 'challenge', 'wager', 'double_or_nothing', 'lifeline', 'power_up', 'auction', 'confidence']
  .map((value) => ({ value, label: pretty(value) }));

const generalKnowledgeTopics = [
  'Nepal GK', 'Geography of Nepal', 'History of Nepal', 'Politics and Constitution',
  'Government and Administration', 'Provinces and Districts', 'Culture and Traditions',
  'Festivals and Religions', 'Famous Personalities', 'National Symbols', 'Economy of Nepal',
  'Current Affairs', 'World GK', 'World Geography', 'World History', 'Countries and Capitals',
  'Continents and Oceans', 'International Organizations', 'World Leaders', 'International Awards',
  'World Records', 'Science and Technology', 'Physics', 'Chemistry', 'Biology', 'Astronomy',
  'Computer Science', 'Inventions and Discoveries', 'Modern Technology', 'Environment and Nature',
  'Climate', 'Wildlife', 'Plants', 'National Parks', 'Conservation', 'Natural Disasters',
  'Sports GK', 'Football', 'Cricket', 'Volleyball', 'Basketball', 'Olympic Games',
  'Sports Personalities', 'Literature and Arts', 'Economy and Finance', 'Health and Education',
  'Miscellaneous GK',
].map((value) => ({ value, label: value }));

const blank: EventForm = {
  name: '',
  description: '',
  type: 'school',
  scope: 'school',
  participationMode: 'individual',
  subject: '',
  competitionCategory: '',
  competitionCategories: [],
  classRange: '4-10',
  difficulty: 'mixed',
  questionCount: 20,
  capacity: 30,
  competitionPath: 'direct_final',
  scheduledAt: null,
  selectionScheduledAt: null,
  selectionQuestionCount: 30,
  selectionDurationMinutes: 45,
  selectionTotalMarks: 100,
  selectionPassMarks: 0,
  selectionMethod: 'overall_rank',
  groupCount: 4,
  membersPerGroup: 4,
  membersPerHouse: 4,
  timetableSlot: null,
  organizerIds: [],
  houseIds: [],
  groupIds: [],
  configureGroupsLater: false,
  classIds: [],
  subjectIds: [],
  levelRange: '4-10',
};

function eventTypeFor(scope: EventForm['scope'], participationMode: EventForm['participationMode']): string {
  if (participationMode === 'house') return 'house';
  if (participationMode === 'group') return 'group';
  if (scope === 'period' || scope === 'subject' || scope === 'class') return 'classroom';
  return 'school';
}

function pretty(value: string) { return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()); }

function recommendedTeacherSlot(slots: TeacherSlot[]): TeacherSlot | null {
  if (!slots.length) return null;
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kathmandu', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  const today = (parts.find((part) => part.type === 'weekday')?.value || '').toLowerCase();
  const minuteNow = Number(parts.find((part) => part.type === 'hour')?.value || 0) * 60
    + Number(parts.find((part) => part.type === 'minute')?.value || 0);
  const toMinute = (value: string) => {
    const [hour, minute] = value.split(':').map(Number);
    return hour * 60 + minute;
  };
  const dayIndex = (day: string) => days.indexOf(day.toLowerCase());
  const ordered = [...slots].sort((a, b) => {
    const da = (dayIndex(a.dayOfWeek) - dayIndex(today) + 7) % 7;
    const db = (dayIndex(b.dayOfWeek) - dayIndex(today) + 7) % 7;
    return da - db || toMinute(a.startTime) - toMinute(b.startTime) || a.periodNumber - b.periodNumber;
  });
  return ordered.find((slot) => slot.dayOfWeek.toLowerCase() === today
    && toMinute(slot.startTime) <= minuteNow && minuteNow < toMinute(slot.endTime))
    || ordered.find((slot) => slot.dayOfWeek.toLowerCase() === today && toMinute(slot.startTime) > minuteNow)
    || ordered[0]
    || null;
}

function dateForTeacherSlot(slot: TeacherSlot, daysBefore = 0): Date {
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const now = new Date();
  const targetDay = dayNames.indexOf(slot.dayOfWeek.toLowerCase());
  const todayDay = dayNames.indexOf(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kathmandu', weekday: 'long',
  }).format(now).toLowerCase());
  let dayOffset = (targetDay - todayDay + 7) % 7;
  const [endHour, endMinute] = slot.endTime.split(':').map(Number);
  const currentParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kathmandu', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const currentMinutes = Number(currentParts.find((part) => part.type === 'hour')?.value || 0) * 60
    + Number(currentParts.find((part) => part.type === 'minute')?.value || 0);
  if (dayOffset === 0 && currentMinutes >= endHour * 60 + endMinute) dayOffset = 7;
  const result = new Date(now);
  result.setDate(result.getDate() + dayOffset - daysBefore);
  const [startHour, startMinute] = slot.startTime.split(':').map(Number);
  result.setHours(startHour || 0, startMinute || 0, 0, 0);
  return result;
}

function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) return 'Something went wrong.';
  const message = error.response?.data?.message;
  return Array.isArray(message) ? message.join(', ') : typeof message === 'string' ? message : error.message;
}

export function EventsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedEventId = searchParams.get('eventId');
  const [events, setEvents] = useState<QuizEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [opened, setOpened] = useState(false);
  const [saving, setSaving] = useState(false);
  const [roundEvent, setRoundEvent] = useState<QuizEvent | null>(null);
  const [roundOpened, setRoundOpened] = useState(false);
  const [roundForm, setRoundForm] = useState<RoundForm>(blankRound);
  const [teacherSlots, setTeacherSlots] = useState<TeacherSlot[]>([]);
  const [staffOptions, setStaffOptions] = useState<StaffUser[]>([]);
  const [form, setForm] = useState<EventForm>(blank);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [participantEvent, setParticipantEvent] = useState<QuizEvent | null>(null);
  const [participantType, setParticipantType] = useState('student');
  const [studentId, setStudentId] = useState<string | null>(null);
  const [participantName, setParticipantName] = useState('');
  const [participantHouseId, setParticipantHouseId] = useState<string | null>(null);
  const [recommendationSource, setRecommendationSource] = useState<'class' | 'house'>('class');
  const [recommendationHouseId, setRecommendationHouseId] = useState<string | null>(null);
  const [students, setStudents] = useState<RosterStudent[]>([]);
  const [houses, setHouses] = useState<HouseChoice[]>([]);
  const [competitionGroups, setCompetitionGroups] = useState<CompetitionGroupChoice[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [classes, setClasses] = useState<RosterClass[]>([]);
  const [subjectChoices, setSubjectChoices] = useState<SubjectChoice[]>([]);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [savingParticipant, setSavingParticipant] = useState(false);
  const [rosterSectionFilter, setRosterSectionFilter] = useState<string | null>(null);
  const pendingSelectionScoreSaves = useRef<Promise<void>[]>([]);
  const selectionDateEdited = useRef(false);
  const finalDateEdited = useRef(false);

  const canOrganize = !['student', 'parent', 'house_coordinator'].includes(user?.role || '');

  const load = useCallback(async () => {
    try {
      const [eventsRes, housesRes, groupsRes] = await Promise.all([
        api.get<QuizEvent[]>('/events'),
        api.get<HouseChoice[]>('/houses').catch(() => ({ data: [] as HouseChoice[] })),
        api.get<CompetitionGroupChoice[]>('/houses/groups').catch(() => ({ data: [] as CompetitionGroupChoice[] })),
      ]);
      setEvents(eventsRes.data);
      setHouses(housesRes.data);
      setCompetitionGroups(groupsRes.data.filter((group) => group.isActive !== false && !group.eventId));
    } catch (error) {
      notifications.show({ title: 'Could not load events', message: errorMessage(error), color: 'red' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  // A quiz can deep-link here to its owning event so roster actions always
  // use the event's recommendation/selection/group-assignment workflow.
  useEffect(() => {
    if (!requestedEventId || !events.some((event) => event._id === requestedEventId)) return;
    setExpanded(requestedEventId);
  }, [requestedEventId, events]);

  useEffect(() => {
    if (!opened || user?.role === 'teacher') return;
    api
      .get<{ data: RosterClass[] }>('/classes', { params: { page: 1, limit: 100, isActive: true } })
      .then(({ data }) => setClasses(data.data))
      .catch((error: unknown) =>
        notifications.show({ title: 'Could not load class sections', message: errorMessage(error), color: 'red' }),
      );
  }, [opened, user?.role]);

  useEffect(() => {
    if (!opened || !['subject', 'class', 'level'].includes(form.scope) || form.classIds.length === 0) {
      setSubjectChoices([]);
      return;
    }
    let active = true;
    setLoadingSubjects(true);
    Promise.all(form.classIds.map((classId) =>
      api.get<SubjectChoice[]>('/academic-management/subjects', { params: { classId } }),
    ))
      .then((responses) => {
        if (!active) return;
        const unique = new Map<string, SubjectChoice>();
        responses.flatMap((response) => response.data).filter((subject) => subject.isActive !== false)
          .forEach((subject) => unique.set(subject._id, subject));
        setSubjectChoices(Array.from(unique.values()).sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch((error: unknown) => {
        if (active) notifications.show({ title: 'Could not load subjects', message: errorMessage(error), color: 'red' });
      })
      .finally(() => { if (active) setLoadingSubjects(false); });
    return () => { active = false; };
  }, [opened, form.scope, form.classIds]);

  useEffect(() => {
    if (!['admin', 'academic_coordinator', 'academic_head', 'principal', 'eca_coordinator', 'quiz_club_coach', 'quiz_coordinator', 'quiz_organizer'].includes(user?.role || '')) return;
    api
      .get<{ data: StaffUser[] }>('/users', { params: { page: 1, limit: 100, isActive: true } })
      .then(({ data }) => {
        setStaffOptions(data.data.filter((u) => !['student', 'parent'].includes(u.role)));
      })
      .catch(() => {});
  }, [user?.role]);

  useEffect(() => {
    if (user?.role !== 'teacher') return;
    type TimetableResponse = {
      currentAcademicYearId?: string;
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
      .get<TimetableResponse>('/academic-management/my-timetable')
      .then(({ data }) => {
        const slots = data.schedules
          .filter((schedule) => {
            if (!data.currentAcademicYearId) return true;
            const yearRef = schedule.academicYearId;
            return typeof yearRef !== 'string' && yearRef._id === data.currentAcademicYearId;
          })
          .flatMap((schedule) => {
            const classRef = schedule.classId;
            const yearRef = schedule.academicYearId;
            if (typeof classRef === 'string' || typeof yearRef === 'string') return [];
            return schedule.entries.flatMap((entry) => {
              const periodRef = entry.periodId;
              const subjectRef = entry.subjectId;
              if (typeof periodRef === 'string' || typeof subjectRef === 'string') return [];
              return [{
                classId: classRef._id,
                className: classRef.className,
                section: classRef.section,
                academicYearId: yearRef._id,
                sessionType: schedule.sessionType,
                subjectId: subjectRef._id,
                subjectName: subjectRef.name,
                periodId: periodRef._id,
                periodNumber: periodRef.periodNumber,
                dayOfWeek: entry.dayOfWeek,
                startTime: periodRef.startTime,
                endTime: periodRef.endTime,
              }];
            });
          });
        const recommended = recommendedTeacherSlot(slots);
        setTeacherSlots(slots);
        if (recommended) {
          setForm((current) => current.scope === 'period' && !current.timetableSlot
            ? {
                ...current,
                timetableSlot: recommended,
                subject: recommended.subjectName,
                classRange: `${recommended.className} ${recommended.section}`,
                classIds: [recommended.classId],
                scheduledAt: finalDateEdited.current ? current.scheduledAt : dateForTeacherSlot(recommended),
                selectionScheduledAt: current.competitionPath === 'with_selection'
                  ? (selectionDateEdited.current ? current.selectionScheduledAt : dateForTeacherSlot(recommended, 1))
                  : null,
              }
            : current);
        }
      })
      .catch((error: unknown) =>
        notifications.show({ title: 'Could not load your timetable', message: errorMessage(error), color: 'red' }),
      );
  }, [user?.role]);

  const applyTeacherSlotFilter = (field: keyof Pick<TeacherSlot, 'dayOfWeek' | 'periodId' | 'classId' | 'section' | 'subjectId'>, value: string) => {
    const current = form.timetableSlot;
    const candidates = teacherSlots.filter((slot) => slot[field] === value);
    if (!candidates.length) return;
    const compatible = candidates.find((slot) =>
      (!current || field === 'dayOfWeek' || slot.dayOfWeek === current.dayOfWeek)
      && (!current || field === 'periodId' || slot.periodId === current.periodId)
      && (!current || field === 'classId' || slot.classId === current.classId)
      && (!current || field === 'section' || slot.section === current.section)
      && (!current || field === 'subjectId' || slot.subjectId === current.subjectId),
    );
    const slot = compatible || candidates[0];
    setForm((currentForm) => ({
      ...currentForm,
      timetableSlot: slot,
      subject: slot.subjectName,
      classRange: `${slot.className} ${slot.section}`,
      classIds: [slot.classId],
      scheduledAt: finalDateEdited.current ? currentForm.scheduledAt : dateForTeacherSlot(slot),
      selectionScheduledAt: currentForm.competitionPath === 'with_selection'
        ? (selectionDateEdited.current ? currentForm.selectionScheduledAt : dateForTeacherSlot(slot, 1))
        : null,
    }));
  };

  const create = async () => {
    if (!form.scheduledAt) {
      return notifications.show({ title: 'अन्तिम प्रतिस्पर्धाको मिति छान्नुहोस्', message: 'अन्तिम प्रतिस्पर्धा हुने नेपाली मिति र समय राख्नुहोस्।', color: 'yellow' });
    }
    if (form.competitionPath === 'with_selection' && !form.selectionScheduledAt) {
      return notifications.show({ title: 'छनोट परीक्षाको मिति छान्नुहोस्', message: 'लिखित छनोट परीक्षा हुने नेपाली मिति र समय राख्नुहोस्।', color: 'yellow' });
    }
    const selectionDay = form.selectionScheduledAt ? new Date(form.selectionScheduledAt) : null;
    const finalDay = new Date(form.scheduledAt);
    const sameCalendarDay = selectionDay && selectionDay.getFullYear() === finalDay.getFullYear()
      && selectionDay.getMonth() === finalDay.getMonth() && selectionDay.getDate() === finalDay.getDate();
    if (form.competitionPath === 'with_selection' && selectionDay
      && (selectionDay.getTime() >= finalDay.getTime() || sameCalendarDay)) {
      return notifications.show({
        title: 'मिति मिलेन',
        message: 'छनोट परीक्षा पहिले र अन्तिम प्रतिस्पर्धा त्यसपछिको छुट्टै नेपाली मितिमा राख्नुहोस्।',
        color: 'yellow',
      });
    }
    if (form.participationMode === 'group' && !form.configureGroupsLater && form.groupIds.length !== form.groupCount) {
      return notifications.show({ title: 'Complete group setup', message: 'Select the configured number of existing groups, or enable “configure groups later”.', color: 'yellow' });
    }
    if (form.participationMode === 'group' && form.groupIds.some((id) => {
      const group = competitionGroups.find((item) => item._id === id);
      return group && group.maxMembers > form.membersPerGroup;
    })) {
      return notifications.show({ title: 'Group capacity mismatch', message: 'Increase the event member limit or choose groups whose maximum capacity fits this event.', color: 'yellow' });
    }
    if (form.scope === 'subject' && form.subjectIds.length === 0) {
      return notifications.show({ title: 'Choose subjects', message: 'Select at least one active subject offered to the chosen class sections.', color: 'yellow' });
    }
    if (form.scope === 'category' && form.competitionCategories.length === 0) {
      return notifications.show({ title: 'Choose categories', message: 'Select at least one competition category.', color: 'yellow' });
    }
    if (form.scope === 'period' && !form.timetableSlot) {
      return notifications.show({
        title: 'Choose a lesson period',
        message: 'Classroom quizzes must be linked to one of your assigned subjects and periods.',
        color: 'yellow',
      });
    }
    setSaving(true);
    try {
      await api.post('/events', {
        ...form,
        type: eventTypeFor(form.scope, form.participationMode),
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        selectionScheduledAt: form.competitionPath === 'with_selection' && form.selectionScheduledAt
          ? new Date(form.selectionScheduledAt).toISOString()
          : undefined,
        groupIds: form.participationMode === 'group' ? form.groupIds : [],
        configureGroupsLater: form.participationMode === 'group' ? form.configureGroupsLater : false,
      });
      setOpened(false);
      selectionDateEdited.current = false;
      finalDateEdited.current = false;
      setForm(blank);
      await load();
      notifications.show({ title: 'Event created', message: 'Your event is ready to organize.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Could not create event', message: errorMessage(error), color: 'red' });
    } finally {
      setSaving(false);
    }
  };

  const patchEvent = async (event: QuizEvent, patch: Record<string, unknown>) => {
    try {
      await api.patch(`/events/${event._id}`, patch);
      await load();
    } catch (error) {
      notifications.show({ title: 'Update failed', message: errorMessage(error), color: 'red' });
    }
  };

  const addRound = (event: QuizEvent) => {
    setRoundEvent(event);
    const isGkEvent = (event.competitionCategories || []).includes('general_knowledge')
      || event.competitionCategory === 'general_knowledge';
    setRoundForm({
      ...blankRound,
      name: `Round ${event.rounds.length + 1}`,
      questionCategoryMode: isGkEvent ? 'category_based' : 'mixed',
      questionCategories: isGkEvent ? ['general_knowledge'] : [],
    });
    setRoundOpened(true);
  };

  const saveRound = async () => {
    if (!roundEvent || !roundForm.name.trim()) return;
    try {
      await api.post(`/events/${roundEvent._id}/rounds`, roundForm);
      setRoundOpened(false);
      setRoundEvent(null);
      setRoundForm(blankRound);
      await load();
      notifications.show({ title: 'Round configured', message: 'The round and its answering/scoring rules have been saved.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Could not add round', message: errorMessage(error), color: 'red' });
    }
  };

  const randomizeEventGroups = async (event: QuizEvent) => {
    try {
      await Promise.all([...pendingSelectionScoreSaves.current]);
      await api.post(`/events/${event._id}/randomize-groups`);
      await load();
      notifications.show({ title: 'Teams assigned', message: 'Selected participants have been assigned into competition groups.', color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Could not assign teams', message: errorMessage(error), color: 'red' });
    }
  };

  const searchStudents = async (
    search: string,
    classId = selectedClassId || undefined,
    houseId = recommendationHouseId || undefined,
    source = recommendationSource,
  ) => {
    setLoadingStudents(true);
    try {
      const { data } = await api.get<{ data: RosterStudent[] }>('/students', {
        params: {
          page: 1,
          limit: 100,
          status: 'active',
          search: search || undefined,
          currentClassId: source === 'class' ? classId : undefined,
          houseId: source === 'house' ? houseId : undefined,
          sortBy: 'firstName',
          sortOrder: 'asc',
        },
      });
      const alreadyActive = new Set(
        (participantEvent?.participants || [])
          .filter((participant) => participant.status !== 'withdrawn' && participant.studentId)
          .map((participant) => participant.studentId),
      );
      setStudents(data.data.filter((student) => !alreadyActive.has(student._id)));
    } catch (error) {
      notifications.show({ title: 'Could not load student roster', message: errorMessage(error), color: 'red' });
    } finally {
      setLoadingStudents(false);
    }
  };

  const openAddParticipant = async (event: QuizEvent) => {
    setParticipantEvent(event);
    setParticipantType('student');
    setStudentId(null);
    setParticipantName('');
    setParticipantHouseId(null);
    setStudentSearch('');
    setSelectedClassId(null);
    const defaultSource: 'class' | 'house' =
      user?.role === 'house_coordinator' || ((event.participationMode === 'house' || event.type === 'house') && user?.role !== 'teacher') ? 'house' : 'class';
    setRecommendationSource(defaultSource);
    setRecommendationHouseId(null);
    let initialClassId: string | undefined;

    if (user?.role === 'teacher' && event.scope === 'period') {
      // Use actual timetable assignments, not classTeacherId: subject teachers
      // may teach a section without being its class teacher.
      const eventClassId = event.timetableSlot?.classId;
      const assignedSlots = teacherSlots.filter((slot) =>
        !eventClassId || slot.classId === eventClassId,
      );
      const uniqueClasses = Array.from(
        new Map(assignedSlots.map((slot) => [slot.classId, {
          _id: slot.classId,
          className: slot.className,
          section: slot.section,
          academicYear: slot.academicYearId,
        }])).values(),
      );
      setClasses(uniqueClasses);
      initialClassId = eventClassId || uniqueClasses[0]?._id;
      if (initialClassId) setSelectedClassId(initialClassId);
    } else if (user?.role !== 'house_coordinator' && (event.participationMode !== 'house' && event.type !== 'house')) {
      try {
        const { data } = await api.get<{ data: RosterClass[] }>('/classes', { params: { page: 1, limit: 100, isActive: true } });
        const eligibleClasses = data.data.filter((schoolClass) => {
          const classTeacherId = typeof schoolClass.classTeacherId === 'string'
            ? schoolClass.classTeacherId
            : schoolClass.classTeacherId?._id;
          const allowedByEvent = !event.classIds?.length || event.classIds.some((classRef) =>
            (typeof classRef === 'string' ? classRef : classRef._id) === schoolClass._id,
          );
          return allowedByEvent && (user?.role !== 'teacher' || classTeacherId === user._id);
        });
        setClasses(eligibleClasses);
        if (eligibleClasses.length === 1) {
          initialClassId = eligibleClasses[0]._id;
          setSelectedClassId(initialClassId);
        }
      } catch (error) {
        notifications.show({ title: 'Could not load class sections', message: errorMessage(error), color: 'red' });
      }
    }

    try {
      const { data } = await api.get<HouseChoice[]>('/houses');
      setHouses(data);
      const eligibleHouses =
        user?.role === 'house_coordinator'
          ? data.filter(
              (house) => (typeof house.coordinatorId === 'string' ? house.coordinatorId : house.coordinatorId?._id) === user._id,
            )
          : data;
      const initialHouseId = eligibleHouses.length === 1 ? eligibleHouses[0]._id : undefined;
      if (initialHouseId) setRecommendationHouseId(initialHouseId);
      await searchStudents('', initialClassId, initialHouseId, defaultSource);
    } catch (error) {
      notifications.show({ title: 'Could not load houses', message: errorMessage(error), color: 'red' });
    }
  };

  const saveParticipant = async () => {
    if (!participantEvent) return;
    const student = students.find((item) => item._id === studentId);
    const house = houses.find((item) => item._id === participantHouseId);
    const name =
      participantType === 'student'
        ? [student?.firstName, student?.middleName, student?.lastName].filter(Boolean).join(' ')
        : participantType === 'house'
          ? house?.name || ''
          : participantName.trim();
    if (!name) {
      return notifications.show({ title: 'Choose a student or enter a name', message: 'A participant name is required.', color: 'yellow' });
    }
    setSavingParticipant(true);
    try {
      await api.post(`/events/${participantEvent._id}/participants`, {
        name,
        type: participantType,
        ...(participantType === 'student' && student ? { studentId: student._id } : {}),
        ...(participantType === 'house' && house ? { houseId: house._id } : {}),
      });
      setParticipantEvent(null);
      await load();
      notifications.show({ title: 'Participant added', message: `${name} has been added to ${participantEvent.name}.`, color: 'green' });
    } catch (error) {
      notifications.show({ title: 'Could not register participant', message: errorMessage(error), color: 'red' });
    } finally {
      setSavingParticipant(false);
    }
  };

  const updateParticipantScore = (eventId: string, idx: number, score: number) => {
    const save = (async () => {
      try {
        await api.patch(`/events/${eventId}/participants/${idx}/score`, { score });
        await load();
      } catch (error) {
        notifications.show({ title: 'Could not save selection score', message: errorMessage(error), color: 'red' });
      }
    })();
    pendingSelectionScoreSaves.current.push(save);
    void save.finally(() => {
      pendingSelectionScoreSaves.current = pendingSelectionScoreSaves.current.filter((pending) => pending !== save);
    });
    return save;
  };

  const selectRankedIndividualParticipants = async (event: QuizEvent) => {
    try {
      await Promise.all([...pendingSelectionScoreSaves.current]);
      await api.post(`/events/${event._id}/select-ranked-individuals`);
      await load();
      notifications.show({
        title: 'Individual qualification completed',
        message: `Top candidates meeting the ${event.selectionPassMarks ?? 0}-mark pass threshold have been selected within the ${event.capacity || 'available'} seat limit.`,
        color: 'green',
      });
    } catch (error) {
      notifications.show({ title: 'Individual qualification failed', message: errorMessage(error), color: 'red' });
    }
  };

  const confirmQualification = async (event: QuizEvent) => {
    try {
      await Promise.all([...pendingSelectionScoreSaves.current]);
      await api.post(`/events/${event._id}/confirm-qualification`);
      await load();
      notifications.show({
        title: 'Final roster confirmed',
        message: 'The written-selection roster is approved. You can now create and link the final competition quiz.',
        color: 'green',
      });
    } catch (error) {
      notifications.show({ title: 'Could not confirm qualification', message: errorMessage(error), color: 'red' });
    }
  };

  const selectRankedHouseMembers = async (event: QuizEvent) => {
    try {
      await Promise.all([...pendingSelectionScoreSaves.current]);
      await api.post(`/events/${event._id}/select-ranked-house`);
      await load();
      notifications.show({
        title: 'House selection completed',
        message: `Top ${event.membersPerHouse || event.membersPerGroup} ranked candidates per participating house have been selected.`,
        color: 'green',
      });
    } catch (error) {
      notifications.show({ title: 'House selection failed', message: errorMessage(error), color: 'red' });
    }
  };

  const updateParticipant = async (eventId: string, idx: number, patch: { status?: string; groupNumber?: number | null; isCaptain?: boolean; isViceCaptain?: boolean }) => {
    try {
      await api.patch(`/events/${eventId}/participants/${idx}`, patch);
      await load();
    } catch (error) {
      notifications.show({ title: 'Participant update failed', message: errorMessage(error), color: 'red' });
    }
  };

  const active = events.filter((event) => ['upcoming', 'live'].includes(event.status)).length;
  const registrations = events.reduce(
    (total, event) => total + event.participants.filter((person) => person.status !== 'withdrawn').length,
    0,
  );

  return (
    <Stack gap="xl">
      <Group justify="space-between" align="flex-end">
        <div>
          <Text size="sm" c="dimmed" fw={600} mb={4}>COMPETITIONS & ACTIVITIES</Text>
          <Title order={1}>Quiz events</Title>
          <Text c="dimmed" mt={6}>Plan school competitions, rounds, organizers, and participant fixtures in one place.</Text>
        </div>
        {canOrganize && (
          <Button
            leftSection={<IconPlus size={17} />}
            onClick={() => {
              const recommended = user?.role === 'teacher' ? recommendedTeacherSlot(teacherSlots) : null;
              selectionDateEdited.current = false;
              finalDateEdited.current = false;
              setForm({
                ...blank,
                scope: user?.role === 'teacher' ? 'period' : 'school',
                type: user?.role === 'teacher' ? 'classroom' : 'school',
                timetableSlot: recommended,
                subject: recommended?.subjectName ?? '',
                classRange: recommended ? `${recommended.className} ${recommended.section}` : blank.classRange,
                classIds: recommended ? [recommended.classId] : [],
                scheduledAt: recommended ? dateForTeacherSlot(recommended) : null,
                competitionPath: 'direct_final',
                selectionScheduledAt: null,
              });
              setOpened(true);
            }}
          >
            Create event
          </Button>
        )}
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <Card withBorder radius="md" padding="lg">
          <Text size="sm" c="dimmed">All events</Text>
          <Title order={2} mt={4}>{events.length}</Title>
        </Card>
        <Card withBorder radius="md" padding="lg">
          <Text size="sm" c="dimmed">Upcoming & live</Text>
          <Title order={2} mt={4}>{active}</Title>
        </Card>
        <Card withBorder radius="md" padding="lg">
          <Text size="sm" c="dimmed">Registered participants</Text>
          <Title order={2} mt={4}>{registrations}</Title>
        </Card>
      </SimpleGrid>

      {loading ? (
        <Text c="dimmed">Loading events…</Text>
      ) : events.length === 0 ? (
        <Card withBorder radius="md" padding="xl">
          <Stack align="center" py="xl">
            <IconCalendarEvent size={38} color="var(--mantine-color-indigo-5)" />
            <Title order={3}>Your event calendar starts here</Title>
            <Text c="dimmed" ta="center">
              Create a quiz event, add participants, plan its preliminary/semifinal/final rounds, and launch quizzes per round.
            </Text>
            {canOrganize && (
              <Button
                onClick={() => {
                  setForm({ ...blank, scope: user?.role === 'teacher' ? 'period' : 'school', type: user?.role === 'teacher' ? 'classroom' : 'school', timetableSlot: user?.role === 'teacher' ? recommendedTeacherSlot(teacherSlots) : null, subject: user?.role === 'teacher' ? recommendedTeacherSlot(teacherSlots)?.subjectName ?? '' : '', classRange: user?.role === 'teacher' && recommendedTeacherSlot(teacherSlots) ? `${recommendedTeacherSlot(teacherSlots)!.className} ${recommendedTeacherSlot(teacherSlots)!.section}` : blank.classRange, classIds: user?.role === 'teacher' && recommendedTeacherSlot(teacherSlots) ? [recommendedTeacherSlot(teacherSlots)!.classId] : [] });
                  setOpened(true);
                }}
              >
                Create your first event
              </Button>
            )}
          </Stack>
        </Card>
      ) : (
        <Stack gap="md">
          {events.map((event) => {
            const canManageEvent = canOrganize && (user?.role !== 'teacher' || event.scope === 'period');
            const ranked = [...event.participants]
              .map((person, originalIndex) => ({ ...person, originalIndex }))
              .filter((person) => person.status !== 'withdrawn')
              .sort((a, b) => b.score - a.score);

            const ownHouseIds = new Set(
              houses
                .filter((house) => {
                  const coordinatorId = typeof house.coordinatorId === 'string' ? house.coordinatorId : house.coordinatorId?._id;
                  return coordinatorId === user?._id;
                })
                .map((house) => house._id),
            );
            const houseVisibleRanked = user?.role === 'house_coordinator'
              ? ranked.filter((person) => {
                  const houseId = typeof person.houseId === 'object' && person.houseId ? person.houseId._id : person.houseId;
                  return Boolean(houseId && ownHouseIds.has(houseId));
                })
              : ranked;
            const rosterSections = Array.from(new Set(houseVisibleRanked.map((person) =>
              person.className ? `${person.className} ${person.section || ''}`.trim() : '',
            ).filter(Boolean))).sort((a, b) => a.localeCompare(b));
            const visibleRanked = rosterSectionFilter
              ? houseVisibleRanked.filter((person) => `${person.className || ''} ${person.section || ''}`.trim() === rosterSectionFilter)
              : houseVisibleRanked;
            const isHouseEvent = event.participationMode === 'house' || event.type === 'house';
            const canManageParticipants = canManageEvent || (user?.role === 'house_coordinator' && isHouseEvent);
            const participantPlaces = event.participationMode === 'individual'
              ? (event.capacity > 0 ? String(event.capacity) : 'No fixed limit')
              : event.participationMode === 'house'
                ? String((event.houseIds?.length || 0) * (event.membersPerHouse || event.membersPerGroup))
                : String(event.groupCount * event.membersPerGroup);

            const participatingHouseIds = new Set(
              (event.houseIds || []).map((house) => typeof house === 'string' ? house : house._id),
            );
            const houseStandings = houses
              .filter((house) => participatingHouseIds.size === 0 || participatingHouseIds.has(house._id))
              .map((house) => {
                const members = event.participants.filter((person) => {
                  const hId = typeof person.houseId === 'string' ? person.houseId : person.houseId?._id;
                  return person.status === 'selected' && hId === house._id;
                });
                return { house, members, score: members.reduce((total, member) => total + member.score, 0) };
              })
              .filter((standing) => standing.members.length > 0 && (user?.role !== 'house_coordinator' || ownHouseIds.has(standing.house._id)))
              .sort((a, b) => b.score - a.score);

            return (
              <Card key={event._id} withBorder radius="md" padding="lg">
                <Grid align="center">
                  <Grid.Col span={{ base: 12, md: 7 }}>
                    <Group gap="sm">
                      <Title order={3}>{event.name}</Title>
                      <Badge variant="light" color={event.status === 'live' ? 'green' : event.status === 'completed' ? 'gray' : 'indigo'}>
                        {pretty(event.status)}
                      </Badge>
                    </Group>
                    <Text c="dimmed" size="sm" mt={6}>
                      {pretty(event.scope)} · {pretty(event.participationMode)} · {event.subject} · Classes {event.classRange}
                    </Text>
                    <Text c="dimmed" size="sm">
                      वि.सं. · पहिलो दिन · लिखित छनोट: {formatNepaliDateTime(event.selectionScheduledAt)} · {event.selectionQuestionCount ?? 30} questions · {event.selectionDurationMinutes ?? 45} min · {event.selectionTotalMarks ?? 100} marks
                    </Text>
                    <Text c="dimmed" size="sm">
                      वि.सं. · दोस्रो दिन · अन्तिम प्रतिस्पर्धा: {formatNepaliDateTime(event.scheduledAt)} · {event.questionCount} final-round questions · {pretty(event.difficulty)}
                    </Text>
                    <Group gap="xs">
                      <Badge color={event.selectionQuizId ? 'teal' : 'yellow'} variant="light">
                        {event.selectionQuizId ? 'Selection exam quiz linked' : 'Selection exam quiz not linked'}
                      </Badge>
                      {event.selectionQuizId && (
                        <Text size="xs" c="dimmed">Quiz ID: {event.selectionQuizId}</Text>
                      )}
                    </Group>
                    {event.timetableSlot && (
                      <Text size="sm" c="indigo" mt={4}>
                        {event.timetableSlot.subjectName} · {event.timetableSlot.className} {event.timetableSlot.section} ·{' '}
                        {event.timetableSlot.dayOfWeek}, Period {event.timetableSlot.periodNumber} ({event.timetableSlot.startTime}–
                        {event.timetableSlot.endTime})
                      </Text>
                    )}
                    <Text c="dimmed" size="sm">
                      {event.participationMode === 'individual'
                        ? `Maximum ${event.capacity || 'unlimited'} individual students`
                        : event.participationMode === 'group'
                          ? `${event.groupCount} event groups · up to ${event.membersPerGroup} members per group`
                          : `${event.houseIds?.length || 0} permanent houses · up to ${event.membersPerHouse || event.membersPerGroup} members per house`} · {pretty(event.rotationType || 'unidirectional')} rotation
                    </Text>
                    {event.description && <Text size="sm" mt="xs">{event.description}</Text>}
                  </Grid.Col>
                  <Grid.Col span={{ base: 12, md: 5 }}>
                    <Group justify="flex-end" wrap="wrap">
                      <Button variant="light" size="sm" onClick={() => setExpanded(expanded === event._id ? null : event._id)}>
                        {expanded === event._id ? 'Hide details' : 'Manage event'}
                      </Button>
                      <Button
                        variant="subtle"
                        size="sm"
                        leftSection={<IconTrophy size={15} />}
                        onClick={() => navigate(`/quiz/manage?eventId=${event._id}`)}
                      >
                        Quizzes
                      </Button>
                      {canManageEvent && (
                        <Select
                          aria-label="Event status"
                          w={140}
                          size="sm"
                          value={event.status}
                          data={['upcoming', 'live', 'completed', 'cancelled'].map((value) => ({ value, label: pretty(value) }))}
                          onChange={(status) => status && void patchEvent(event, { status })}
                        />
                      )}
                    </Group>
                  </Grid.Col>
                </Grid>

                {expanded === event._id && (
                  <Stack mt="lg" pt="md" style={{ borderTop: '1px solid var(--mantine-color-default-border)' }} gap="md">
                    <Group justify="space-between">
                      <Group>
                        <Text fw={700}>Rounds</Text>
                        <Badge variant="light">{event.rounds.length}</Badge>
                      </Group>
                      {canManageEvent && (
                        <Button size="xs" variant="light" leftSection={<IconPlus size={14} />} onClick={() => void addRound(event)}>
                          Add round
                        </Button>
                      )}
                    </Group>
                    <Group gap="xs">
                      {event.rounds.map((round, index) => (
                        <Group key={`${round.name}-${index}`} gap={5}>
                          <Stack gap={2}>
                            <Badge size="lg" variant={round.status === 'completed' ? 'filled' : 'light'}>
                              {round.name}
                            </Badge>
                            <Text size="xs" c="dimmed">{pretty(round.format || 'standard_qa')} · {pretty(round.answerMode || 'direct')}</Text>
                          </Stack>
                          {canManageEvent && (
                            <Select
                              aria-label={`Status for ${round.name}`}
                              size="xs"
                              w={125}
                              value={round.status}
                              data={['scheduled', 'live', 'completed']}
                              onChange={(status) =>
                                status &&
                                void api
                                  .patch(`/events/${event._id}/rounds/${index}`, { status })
                                  .then(load)
                                  .catch((error: unknown) =>
                                    notifications.show({ title: 'Round update failed', message: errorMessage(error), color: 'red' }),
                                  )
                              }
                            />
                          )}
                        </Group>
                      ))}
                    </Group>

                    {(event.participationMode === 'house' || event.type === 'house') && houseStandings.length > 0 && (
                      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
                        {houseStandings.map(({ house, members, score }, index) => (
                          <Card key={house._id} withBorder radius="md" padding="sm">
                            <Group justify="space-between">
                              <Text fw={700}>
                                {index + 1}. {house.name}                              </Text>
                              <Badge color={house.color}>{score} pts</Badge>
                            </Group>
                            <Text size="xs" c="dimmed">{members.length} selected members</Text>
                          </Card>
                        ))}
                      </SimpleGrid>
                    )}

                    <Group justify="space-between" mt="xs">
                      <Group>
                        <Text fw={700}>Participants & teams</Text>
                        <Badge variant="light">
                          {visibleRanked.filter((person) => person.status === 'selected').length} selected ·{' '}
                          {participantPlaces} places
                        </Badge>
                      </Group>
                      <Group>
                        {user?.role !== 'student' && user?.role !== 'parent' && user?.role !== 'house_coordinator' && (
                          <Button size="xs" variant="light" leftSection={<IconPlus size={14} />} onClick={() => void openAddParticipant(event)}>
                            Add / recommend participant
                          </Button>
                        )}
                        {canManageEvent && (
                          <Switch
                            size="sm"
                            label="Applications open"
                            checked={event.applicationsOpen}
                            onChange={(e) => void patchEvent(event, { applicationsOpen: e.currentTarget.checked })}
                          />
                        )}
                        {canManageEvent && event.participationMode === 'individual' && (
                          <Button
                            size="xs"
                            variant="filled"
                            disabled={event.applicationsOpen || !event.participants.some((person) => person.status !== 'withdrawn')}
                            onClick={() => void selectRankedIndividualParticipants(event)}
                          >
                            Rank & select individual finalists
                          </Button>
                        )}
                        {(canManageEvent || user?.role === 'house_coordinator') &&
                          (event.participationMode === 'house' || event.type === 'house') && (
                            <Button
                              size="xs"
                              variant="filled"
                              disabled={event.applicationsOpen || !visibleRanked.some((person) => person.status !== 'withdrawn' && person.houseId)}
                              onClick={() => void selectRankedHouseMembers(event)}
                            >
                              Select top-ranked house members
                            </Button>
                          )}
                        {canManageEvent && (event.participationMode === 'group' || event.type === 'group') && (
                          <Button
                            size="xs"
                            variant="filled"
                            disabled={event.applicationsOpen || !event.participants.some((person) => person.status !== 'withdrawn')}
                            onClick={() => void randomizeEventGroups(event)}
                          >
                            Select top-ranked & assign groups
                          </Button>
                        )}
                      </Group>
                    </Group>

                    {event.competitionPath === 'with_selection' && (
                      <Card withBorder padding="md" radius="md">
                        <Group justify="space-between" align="center">
                          <div>
                            <Text fw={700}>Written-selection qualification</Text>
                            <Text size="sm" c="dimmed">
                              {event.participants.filter((person) => person.studentId && person.status !== 'withdrawn' && person.selectionScoreRecorded).length}
                              {' / '}
                              {event.participants.filter((person) => person.studentId && person.status !== 'withdrawn').length}
                              {' '}candidates scored · {event.participants.filter((person) => person.status === 'selected').length} selected
                            </Text>
                          </div>
                          <Badge color={event.qualificationConfirmed ? 'green' : 'yellow'} variant="light">
                            {event.qualificationConfirmed ? 'Qualification confirmed' : 'Awaiting confirmation'}
                          </Badge>
                        </Group>
                        {canManageEvent && (
                          <Group justify="space-between" mt="sm">
                            <Text size="xs" c="dimmed">
                              Review scores and selected candidates below. You can manually select or withdraw candidates when a cutoff tie needs resolution.
                            </Text>
                            <Button
                              size="sm"
                              color="green"
                              disabled={event.applicationsOpen
                                || !event.participants.some((person) => person.status === 'selected')
                                || event.participants.some((person) => person.studentId && person.status !== 'withdrawn' && !person.selectionScoreRecorded)
                                || !!event.qualificationConfirmed}
                              onClick={() => void confirmQualification(event)}
                            >
                              Confirm final roster
                            </Button>
                          </Group>
                        )}
                        {event.qualificationConfirmed && (
                          <Text size="sm" c="green" mt="xs">
                            The final roster is approved. Any later score or participant-status change will require confirmation again.
                          </Text>
                        )}
                      </Card>
                    )}

                    {canManageParticipants && rosterSections.length > 0 && (
                      <Group align="end" gap="sm">
                        <Select
                          label="Filter roster by class / section"
                          placeholder="All class sections"
                          clearable
                          searchable
                          w={260}
                          data={rosterSections.map((section) => ({ value: section, label: section }))}
                          value={rosterSectionFilter}
                          onChange={setRosterSectionFilter}
                        />
                        <Text size="xs" c="dimmed">{visibleRanked.length} of {houseVisibleRanked.length} participants shown</Text>
                      </Group>
                    )}

                    {visibleRanked.length > 0 && (
                      <Table striped withTableBorder>
                        <Table.Thead>
                          <Table.Tr>
                            <Table.Th>Participant</Table.Th>
                            <Table.Th>Class / Section</Table.Th>
                            <Table.Th>Type</Table.Th>
                            <Table.Th>Group / House</Table.Th>
                            <Table.Th>Score</Table.Th>
                            <Table.Th>Status</Table.Th>
                            {canManageParticipants && <Table.Th>Action</Table.Th>}
                          </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                          {visibleRanked.map((person) => (
                            <Table.Tr key={`${person.name}-${person.originalIndex}`}>
                              <Table.Td>{person.name}</Table.Td>
                              <Table.Td>{person.className ? `${person.className} ${person.section || ''}`.trim() : '—'}</Table.Td>
                              <Table.Td>{pretty(person.type)}</Table.Td>
                              <Table.Td>
                                {(event.participationMode === 'house' || event.type === 'house')
                                  ? (typeof person.houseId === 'object' && person.houseId
                                    ? person.houseId.name
                                    : houses.find((house) => house._id === person.houseId)?.name || 'Unassigned house')
                                  : person.groupNumber ? `Group ${person.groupNumber}` : '—'}
                                {person.isCaptain && <Badge ml={6} size="xs" color="yellow">Captain</Badge>}
                                {person.isViceCaptain && <Badge ml={6} size="xs" color="violet">Vice-captain</Badge>}
                              </Table.Td>
                              <Table.Td>
                                {canManageEvent || (
                                  user?.role === 'house_coordinator' &&
                                  (event.participationMode === 'house' || event.type === 'house') &&
                                  houses.some((house) => {
                                    const houseId = typeof person.houseId === 'object' && person.houseId ? person.houseId._id : person.houseId;
                                    const coordinatorId = typeof house.coordinatorId === 'string' ? house.coordinatorId : house.coordinatorId?._id;
                                    return house._id === houseId && coordinatorId === user._id;
                                  })
                                ) ? (
                                  <NumberInput
                                    size="xs"
                                    w={88}
                                    min={0}
                                    max={event.selectionTotalMarks ?? 100}
                                    defaultValue={person.selectionScore}
                                    onBlur={(blurEvent) => {
                                      const score = Number(blurEvent.currentTarget.value);
                                      if (Number.isFinite(score) && (score !== person.selectionScore || !person.selectionScoreRecorded)) {
                                        void updateParticipantScore(event._id, person.originalIndex, score);
                                      }
                                    }}
                                  />
                                ) : person.selectionScore}
                              </Table.Td>
                              <Table.Td>
                                <Badge
                                  variant="light"
                                  color={person.status === 'selected' ? 'green' : person.status === 'withdrawn' ? 'red' : 'gray'}
                                >
                                  {person.status}
                                </Badge>
                              </Table.Td>
                              {canManageParticipants && (
                                <Table.Td>
                                  <Group gap="xs">
                                    {person.status !== 'selected' && (
                                      <Button
                                        size="xs"
                                        variant="light"
                                        color="green"
                                        onClick={() => void updateParticipant(event._id, person.originalIndex, { status: 'selected' })}
                                      >
                                        Select
                                      </Button>
                                    )}
                                    {person.status === 'selected' && (event.participationMode === 'group' || event.type === 'group') && (
                                      <Select
                                        aria-label={`Group assignment for ${person.name}`}
                                        size="xs"
                                        w={112}
                                        placeholder="Assign group"
                                        clearable
                                        value={person.groupNumber ? String(person.groupNumber) : null}
                                        data={Array.from({ length: event.groupCount }, (_, index) => ({
                                          value: String(index + 1),
                                          label: `Group ${index + 1}`,
                                        }))}
                                        onChange={(value) => void updateParticipant(event._id, person.originalIndex, {
                                          groupNumber: value ? Number(value) : null,
                                          ...(person.isCaptain && !value ? { isCaptain: false } : {}),
                                        })}
                                      />
                                    )}
                                    {person.status === 'selected' && (event.participationMode === 'group' || event.type === 'group' || event.participationMode === 'house' || event.type === 'house') && (
                                      <>
                                        <Button
                                          size="xs"
                                          variant={person.isCaptain ? 'filled' : 'light'}
                                          color="yellow"
                                          disabled={!((event.participationMode === 'house' || event.type === 'house') || person.groupNumber)}
                                          onClick={() => void updateParticipant(event._id, person.originalIndex, { isCaptain: !person.isCaptain })}
                                        >
                                          {person.isCaptain ? 'Captain ✓' : 'Make captain'}
                                        </Button>
                                        <Button
                                          size="xs"
                                          variant={person.isViceCaptain ? 'filled' : 'light'}
                                          color="violet"
                                          disabled={!((event.participationMode === 'house' || event.type === 'house') || person.groupNumber)}
                                          onClick={() => void updateParticipant(event._id, person.originalIndex, { isViceCaptain: !person.isViceCaptain })}
                                        >
                                          {person.isViceCaptain ? 'Vice-captain ✓' : 'Make vice'}
                                        </Button>
                                      </>
                                    )}
                                    {person.status !== 'withdrawn' && (
                                      <Button
                                        size="xs"
                                        variant="subtle"
                                        color="red"
                                        onClick={() => void updateParticipant(event._id, person.originalIndex, { status: 'withdrawn' })}
                                      >
                                        Withdraw
                                      </Button>
                                    )}
                                  </Group>
                                </Table.Td>
                              )}
                            </Table.Tr>
                          ))}
                        </Table.Tbody>
                      </Table>
                    )}
                  </Stack>
                )}
              </Card>
            );
          })}
        </Stack>
      )}

      <Modal opened={opened} onClose={() => setOpened(false)} title={<Title order={3}>Create quiz event</Title>} size="xl" centered>
        <Stack gap="md">
          <Text fw={700}>1. Event details</Text>
          <TextInput
            label="Event name"
            placeholder="Annual inter-house quiz"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.currentTarget.value })}
          />
          <Textarea
            label="Description"
            placeholder="What is this event about?"
            autosize
            minRows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.currentTarget.value })}
          />
          <Divider />
          <Text fw={700}>2. Competition scope and participants</Text>
          <Grid>
            <Grid.Col span={12}>
              <Text size="sm" fw={600}>Choose the quiz event type</Text>
              {user?.role === 'teacher' ? (
                <Badge size="lg" variant="light" color="blue">Period-wise classroom quiz</Badge>
              ) : (
                <SegmentedControl
                  fullWidth
                  value={form.scope}
                  data={[
                    ...(!['eca_coordinator', 'quiz_club_coach', 'quiz_coordinator', 'quiz_organizer'].includes(user?.role || '')
                      ? [{ value: 'subject', label: 'Subject-wise' }]
                      : []),
                    { value: 'class', label: 'Class-wise' },
                    { value: 'level', label: 'Level-wise' },
                    { value: 'category', label: 'Category-wise' },
                    { value: 'school', label: 'School-wide' },
                  ]}
                  onChange={(scope) => {
                    const participationMode = form.participationMode;
                    const type = eventTypeFor(scope as EventForm['scope'], participationMode as EventForm['participationMode']);
                    setForm({
                      ...form,
                      scope: scope as EventForm['scope'],
                      type,
                      timetableSlot: null,
                      houseIds: type === 'house' ? form.houseIds : [],
                    });
                  }}
                />
              )}
              <Text size="xs" c="dimmed" mt={5}>
                {form.scope === 'period'
                  ? 'A subject teacher creates a quiz for one assigned class, subject, day and timetable period.'
                  : form.scope === 'subject'
                    ? 'Compare students or teams across selected classes using one or more academic subjects.'
                    : form.scope === 'class'
                      ? 'Run a competition between sections or classes.'
                      : form.scope === 'level'
                        ? 'Run a competition between selected academic grade levels.'
                        : form.scope === 'category'
                          ? 'Build a competition around selected knowledge or subject categories.'
                          : 'Open the competition to eligible students across the school.'}
              </Text>
            </Grid.Col>
            <Grid.Col span={12}>
              <Text size="sm" fw={600}>Choose participation mode</Text>
              <Tabs
                value={form.participationMode}
                onChange={(participationMode) => {
                  if (!participationMode) return;
                  const type = eventTypeFor(form.scope, participationMode as EventForm['participationMode']);
                  setForm({
                    ...form,
                    participationMode: participationMode as EventForm['participationMode'],
                    type,
                    groupCount: participationMode === 'house' ? 4 : form.groupCount,
                    houseIds: type === 'house' ? form.houseIds : [],
                  });
                }}
                keepMounted={false}
              >
                <Tabs.List grow>
                  <Tabs.Tab value="individual">Individual</Tabs.Tab>
                  <Tabs.Tab value="group">Groups</Tabs.Tab>
                  <Tabs.Tab value="house">Houses</Tabs.Tab>
                </Tabs.List>
              </Tabs>
              <Text size="xs" c="dimmed" mt={5}>
                {form.participationMode === 'individual'
                  ? 'Each student competes individually in this quiz.'
                  : form.participationMode === 'group'
                    ? 'Selected students are automatically distributed into event-only groups. No reusable Competition Group is needed.'
                    : 'Existing permanent school houses compete in this quiz; new permanent houses cannot be created here.'}
              </Text>
            </Grid.Col>
            <Grid.Col span={12}>
              <Divider my="xs" />
              <Text fw={700}>
                {form.scope === 'period' ? 'Period and subject setup' :
                  form.scope === 'subject' ? 'Subject competition setup' :
                    form.scope === 'class' ? 'Class and section setup' :
                      form.scope === 'level' ? 'Academic level setup' :
                        form.scope === 'category' ? 'Category competition setup' : 'School-wide competition setup'}
              </Text>
            </Grid.Col>
            {user?.role === 'teacher' && form.scope === 'period' && (
              <Grid.Col span={12}>
                <Paper withBorder radius="md" p="md">
                  <Stack gap="sm">
                    <Group justify="space-between" align="center">
                      <Text fw={700}>Choose your class timetable slot</Text>
                      <Badge color={form.timetableSlot ? 'teal' : 'yellow'} variant="light">
                        {form.timetableSlot ? 'Schedule selected' : 'Choose a day and period'}
                      </Badge>
                    </Group>
                    <Text size="sm" c="dimmed">
                      The current or next available lesson is preselected. Change the day or period at any time; its duration, subject, class and section update automatically from your published timetable.
                    </Text>
                    <Grid>
                      <Grid.Col span={{ base: 12, sm: 4 }}>
                        <Select
                          label="Day"
                          placeholder="Choose day"
                          searchable
                          data={Array.from(new Map(teacherSlots.map((slot) => [slot.dayOfWeek, {
                            value: slot.dayOfWeek,
                            label: slot.dayOfWeek.charAt(0).toUpperCase() + slot.dayOfWeek.slice(1),
                          }])).values())}
                          value={form.timetableSlot?.dayOfWeek || null}
                          onChange={(value) => value && applyTeacherSlotFilter('dayOfWeek', value)}
                          disabled={!teacherSlots.length}
                        />
                      </Grid.Col>
                      <Grid.Col span={{ base: 12, sm: 4 }}>
                        <Select
                          label="Period"
                          placeholder="Choose period"
                          searchable
                          data={Array.from(new Map(teacherSlots
                            .filter((slot) => !form.timetableSlot?.dayOfWeek || slot.dayOfWeek === form.timetableSlot.dayOfWeek)
                            .map((slot) => [slot.periodId, {
                              value: slot.periodId,
                              label: `Period ${slot.periodNumber} · ${slot.startTime}–${slot.endTime} (${Math.max(0, (Number(slot.endTime.slice(0, 2)) * 60 + Number(slot.endTime.slice(3, 5))) - (Number(slot.startTime.slice(0, 2)) * 60 + Number(slot.startTime.slice(3, 5))))} min)`,
                            }])).values())}
                          value={form.timetableSlot?.periodId || null}
                          onChange={(value) => value && applyTeacherSlotFilter('periodId', value)}
                          disabled={!teacherSlots.length || !form.timetableSlot?.dayOfWeek}
                        />
                      </Grid.Col>
                      <Grid.Col span={{ base: 12, sm: 4 }}>
                        <NumberInput
                          label="Time duration (minutes)"
                          value={form.timetableSlot
                            ? Math.max(0, (Number(form.timetableSlot.endTime.slice(0, 2)) * 60 + Number(form.timetableSlot.endTime.slice(3, 5)))
                              - (Number(form.timetableSlot.startTime.slice(0, 2)) * 60 + Number(form.timetableSlot.startTime.slice(3, 5))))
                            : 0}
                          readOnly
                          min={0}
                          hideControls
                        />
                      </Grid.Col>
                    </Grid>
                    {form.timetableSlot && (
                      <Paper radius="md" p="sm" bg="var(--mantine-color-default-hover)">
                        <Group justify="space-between" wrap="wrap">
                          <Text size="sm" fw={600}>
                            {form.timetableSlot.dayOfWeek} · Period {form.timetableSlot.periodNumber}
                          </Text>
                          <Badge variant="light">
                            {form.timetableSlot.startTime}–{form.timetableSlot.endTime}
                          </Badge>
                        </Group>
                        <Text size="sm" c="dimmed">
                          Automatically selected: {form.timetableSlot.subjectName} · {form.timetableSlot.className} {form.timetableSlot.section}
                        </Text>
                      </Paper>
                    )}
                    {!teacherSlots.length && (
                      <Text size="xs" c="dimmed">
                        Your account needs a published timetable assignment to create a classroom quiz.
                      </Text>
                    )}
                  </Stack>
                </Paper>
              </Grid.Col>
            )}
            {!(user?.role === 'teacher' && form.scope === 'period') && (
            <Grid.Col span={6}>
              <TextInput
                label="Subject"
                placeholder="General knowledge"
                required
                disabled={(user?.role === 'teacher' && form.scope === 'period') || form.scope === 'subject'}
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.currentTarget.value })}
              />
            </Grid.Col>
            )}
            {!(user?.role === 'teacher' && form.scope === 'period') && (form.scope === 'level' ? (
              <Grid.Col span={6}>
                <TextInput
                  label="Level / grade range"
                  placeholder="e.g. Grades 4-5, 6-8 or 9-10"
                  required
                  value={form.levelRange}
                  onChange={(e) => setForm({ ...form, levelRange: e.currentTarget.value, classRange: e.currentTarget.value })}
                />
              </Grid.Col>
            ) : (
              <Grid.Col span={6}>
                <TextInput
                  label="Class range / target"
                  placeholder="e.g. 6-8 or 7A"
                  required
                  value={form.classRange}
                  onChange={(e) => setForm({ ...form, classRange: e.currentTarget.value })}
                />
              </Grid.Col>
            ))}
            {['subject', 'class', 'level'].includes(form.scope) && (
              <Grid.Col span={12}>
                <MultiSelect
                  label="Eligible class sections"
                  description="Select the current academic-year class sections eligible for this competition."
                  searchable
                  clearable
                  data={classes.map((item) => ({
                    value: item._id,
                    label: `${item.className} ${item.section} · ${item.academicYear}`,
                  }))}
                  value={form.classIds}
                  onChange={(classIds) => setForm({ ...form, classIds, subjectIds: [], subject: '' })}
                />
              </Grid.Col>
            )}
            {form.scope === 'category' && (
              <Grid.Col span={12}>
                <MultiSelect
                  label="Competition categories"
                  description="Select the real quiz categories this event will cover."
                  data={['subject_wise', 'general_knowledge', 'computer_technology', 'sports', 'religion_culture', 'health_environment'].map((value) => ({ value, label: pretty(value) }))}
                  value={form.competitionCategories}
                  onChange={(competitionCategories) => setForm({
                    ...form,
                    competitionCategories,
                    competitionCategory: competitionCategories.join(', '),
                    subject: competitionCategories.includes('general_knowledge') && !form.subject.trim()
                      ? 'General Knowledge'
                      : form.subject,
                  })}
                  searchable
                  clearable
                />
              </Grid.Col>
            )}
            {form.scope === 'subject' && (
              <Grid.Col span={12}>
                <MultiSelect
                  label="Subjects for this competition"
                  description="Only active subjects offered to the selected class sections are listed."
                  placeholder={form.classIds.length ? 'Choose one or more subjects' : 'Select eligible class sections first'}
                  searchable
                  clearable
                  disabled={!form.classIds.length || loadingSubjects}
                  data={subjectChoices.map((subject) => ({ value: subject._id, label: `${subject.name} (${subject.code})` }))}
                  value={form.subjectIds}
                  onChange={(subjectIds) => setForm({
                    ...form,
                    subjectIds,
                    subject: subjectChoices.filter((subject) => subjectIds.includes(subject._id)).map((subject) => subject.name).join(', '),
                  })}
                />
                {!form.classIds.length && <Text size="xs" c="dimmed">Choose eligible class sections above to load their subjects.</Text>}
              </Grid.Col>
            )}
            <Grid.Col span={6}>
              <Select
                label="Difficulty"
                data={['easy', 'medium', 'hard', 'mixed'].map((v) => ({ value: v, label: pretty(v) }))}
                value={form.difficulty}
                onChange={(v) => v && setForm({ ...form, difficulty: v })}
              />
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput
                label="Question count"
                min={1}
                max={200}
                value={form.questionCount}
                onChange={(v) => setForm({ ...form, questionCount: Number(v) || 20 })}
              />
            </Grid.Col>
            {form.participationMode === 'individual' && (
              <Grid.Col span={4}>
                <NumberInput
                  label="Maximum individual students"
                  description="The event will reject additional student registrations after this limit."
                  min={1}
                  max={500}
                  value={form.capacity}
                  onChange={(v) => setForm({ ...form, capacity: Number(v) || 1 })}
                />
              </Grid.Col>
            )}
            {form.participationMode === 'group' && (
              <Grid.Col span={4}>
                <NumberInput
                  label="Number of event groups"
                  description="Temporary groups are formed from selected students."
                  min={1}
                  max={50}
                  value={form.groupCount}
                  onChange={(v) => setForm({ ...form, groupCount: Number(v) || 1 })}
                />
              </Grid.Col>
            )}
            {form.participationMode === 'house' && (
              <Grid.Col span={12}>
                <MultiSelect
                  label="Select existing houses (optional)"
                  description="Leave empty to include all active permanent school houses (maximum four)."
                  data={houses.map((house) => ({ value: house._id, label: house.name }))}
                  value={form.houseIds}
                  maxValues={Math.min(form.groupCount, 4)}
                  onChange={(houseIds) => setForm({ ...form, houseIds })}
                  searchable
                  clearable
                />
              </Grid.Col>
            )}
            {form.participationMode === 'group' && (
              <Grid.Col span={4}>
                <NumberInput
                  label="Maximum members per group"
                  min={1}
                  max={30}
                  value={form.membersPerGroup}
                  onChange={(v) => setForm({ ...form, membersPerGroup: Number(v) || 1 })}
                />
              </Grid.Col>
            )}
            {form.participationMode === 'group' && (
              <>
                <Grid.Col span={12}>
                  <MultiSelect
                    label="Attach existing competition groups"
                    description="Choose existing unassigned groups. You can create new groups later from Academic Management → Houses."
                    data={competitionGroups.map((group) => ({
                      value: group._id,
                      label: `${group.name}${group.code ? ` (${group.code})` : ''} · up to ${group.maxMembers} members`,
                    }))}
                    value={form.groupIds}
                    onChange={(groupIds) => setForm({ ...form, groupIds })}
                    maxValues={form.groupCount}
                    searchable
                    clearable
                  />
                </Grid.Col>
                <Grid.Col span={12}>
                  <Switch
                    label="Configure or create groups after creating this event"
                    description="Create the event now and attach or create its groups later."
                    checked={form.configureGroupsLater}
                    onChange={(e) => setForm({ ...form, configureGroupsLater: e.currentTarget.checked })}
                  />
                </Grid.Col>
              </>
            )}
            {form.participationMode === 'house' && (
              <Grid.Col span={4}>
                <NumberInput
                  label="Maximum selected members per house"
                  description="Applied independently to each participating permanent house."
                  min={1}
                  max={30}
                  value={form.membersPerHouse}
                  onChange={(v) => setForm({ ...form, membersPerHouse: Number(v) || 1 })}
                />
              </Grid.Col>
            )}
            <Grid.Col span={12}>
              <Text size="xs" c="dimmed">
                {form.participationMode === 'individual'
                  ? `Up to ${form.capacity} students compete individually.`
                  : form.participationMode === 'house'
                    ? 'Only selected permanent school houses compete. The member limit applies separately to each house.'
                    : `${form.groupCount} event groups will be created from selected students, with up to ${form.membersPerGroup} students in each group.`}
              </Text>
            </Grid.Col>
            <Grid.Col span={12}>
              <Divider my="xs" />
              <Text fw={700} mb="xs">4. Competition schedule</Text>
              <SegmentedControl
                fullWidth
                value={form.competitionPath}
                data={[
                  { value: 'direct_final', label: 'Direct final round' },
                  { value: 'with_selection', label: 'With selection round' },
                ]}
                onChange={(value) => setForm({
                  ...form,
                  competitionPath: value as EventForm['competitionPath'],
                  selectionScheduledAt: value === 'with_selection'
                    ? (form.selectionScheduledAt || (form.timetableSlot ? dateForTeacherSlot(form.timetableSlot, 1) : null))
                    : null,
                })}
              />
              <Stack gap="sm">
                {form.competitionPath === 'with_selection' && (
                  <Card withBorder radius="md" p="md">
                    <Group justify="space-between" mb="xs">
                      <Badge color="blue" variant="light">पहिलो दिन</Badge>
                      <Text size="sm" fw={600}>लिखित छनोट परीक्षा</Text>
                    </Group>
                    <NepaliDateTimePicker
                      label="छनोट परीक्षाको मिति र समय (वि.सं.)"
                      description="सबै योग्य विद्यार्थीले यस लिखित परीक्षामा सहभागी हुन्छन्।"
                      required
                      value={form.selectionScheduledAt}
                      onChange={(value) => { selectionDateEdited.current = true; setForm({ ...form, selectionScheduledAt: value }); }}
                    />
                  </Card>
                )}
                <Card withBorder radius="md" p="md">
                  <Group justify="space-between" mb="xs">
                    <Badge color="green" variant="light">
                      {form.competitionPath === 'with_selection' ? 'दोस्रो दिन · छनोटपछि' : 'प्रत्यक्ष अन्तिम चरण'}
                    </Badge>
                    <Text size="sm" fw={600}>अन्तिम प्रतिस्पर्धा</Text>
                  </Group>
                  <NepaliDateTimePicker
                    label="अन्तिम प्रतिस्पर्धाको मिति र समय (वि.सं.)"
                    description="यस समयमा अन्तिम प्रतिस्पर्धा सञ्चालन हुनेछ।"
                    required
                    minDate={form.competitionPath === 'with_selection' && form.selectionScheduledAt
                      ? (() => { const next = new Date(form.selectionScheduledAt); next.setDate(next.getDate() + 1); return next; })()
                      : undefined}
                    value={form.scheduledAt}
                    onChange={(value) => { finalDateEdited.current = true; setForm({ ...form, scheduledAt: value }); }}
                  />
                </Card>
                {form.competitionPath === 'with_selection' && form.selectionScheduledAt && form.scheduledAt && (
                  <Text size="sm" c={
                    new Date(form.selectionScheduledAt).getTime() < new Date(form.scheduledAt).getTime() &&
                    new Date(form.selectionScheduledAt).toDateString() !== new Date(form.scheduledAt).toDateString()
                      ? "teal"
                      : "red"
                  }>
                    {new Date(form.selectionScheduledAt).getTime() < new Date(form.scheduledAt).getTime() &&
                    new Date(form.selectionScheduledAt).toDateString() !== new Date(form.scheduledAt).toDateString()
                      ? "मिति मिलेको छ: छनोट परीक्षा पहिले र अन्तिम प्रतिस्पर्धा पछिल्लो दिनमा छ।"
                      : "मिति मिलेन: अन्तिम प्रतिस्पर्धा छनोट परीक्षाभन्दा पछिल्लो नेपाली मितिमा हुनुपर्छ।"}
                  </Text>
                )}
              </Stack>
              {form.competitionPath === 'with_selection' && (
                <>
              <Text fw={700} mt="sm">5. Selection examination settings</Text>
              <Grid>
                <Grid.Col span={4}>
                  <NumberInput label="Number of selection questions" min={1} max={200} value={form.selectionQuestionCount} onChange={(v) => setForm({ ...form, selectionQuestionCount: Number(v) || 1 })}/>
                </Grid.Col>
                <Grid.Col span={4}>
                  <NumberInput label="Selection duration (minutes)" min={1} max={300} value={form.selectionDurationMinutes} onChange={(v) => setForm({ ...form, selectionDurationMinutes: Number(v) || 1 })}/>
                </Grid.Col>
                <Grid.Col span={4}>
                  <NumberInput label="Selection examination total marks" min={1} max={1000} value={form.selectionTotalMarks} onChange={(v) => setForm({ ...form, selectionTotalMarks: Number(v) || 1 })}/>
                </Grid.Col>
                <Grid.Col span={8}>
                  <Select
                    label="How should finalists be selected?"
                    data={[
                      { value: 'overall_rank', label: 'Top-ranked students across all eligible students' },
                      { value: 'section_quota', label: 'Top students from each class section (section quota)' },
                      { value: 'within_house', label: 'Top students ranked separately within each house' },
                    ]}
                    value={form.participationMode === 'house' ? 'within_house' : form.selectionMethod}
                    disabled={form.participationMode === 'house'}
                    onChange={(value) => value && setForm({ ...form, selectionMethod: value as EventForm['selectionMethod'] })}
                  />
                </Grid.Col>
                <Grid.Col span={12}>
                  <Text size="xs" c="dimmed">The written test is separate from final-round questions. Individual finalists are limited by the individual student count; group and house finalists are determined by the team and member limits above.</Text>
                </Grid.Col>
              </Grid>
                </>
              )}
              <Text fw={700} mb="xs">6. Organizers</Text>
            </Grid.Col>
            {staffOptions.length > 0 && (
              <Grid.Col span={12}>
                <MultiSelect
                  label="Assign event organizers (optional)"
                  placeholder="Grant event management permission to teachers or staff"
                  searchable
                  data={staffOptions.map((s) => ({
                    value: s._id,
                    label: `${s.displayName || s.username || s._id} (${pretty(s.role)})`,
                  }))}
                  value={form.organizerIds}
                  onChange={(organizerIds) => setForm({ ...form, organizerIds })}
                />
              </Grid.Col>
            )}

          </Grid>
          <Group mt="md" justify="flex-end">
            <Button variant="default" onClick={() => setOpened(false)}>Cancel</Button>
            <Button
              loading={saving}
              onClick={() => void create()}
              disabled={!form.name.trim() || !form.subject.trim() || !form.classRange.trim() || !form.scheduledAt || (form.competitionPath === 'with_selection' && !form.selectionScheduledAt)}
            >
              {form.scope === 'period' && !form.timetableSlot ? 'Choose a period first' : 'Create event'}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={roundOpened} onClose={() => setRoundOpened(false)} title={<Title order={3}>Configure competition round</Title>} size="xl" centered>
        <Stack gap="md">
          <Text fw={700}>Round identity and question mix</Text>
          <TextInput
            label="Round name"
            required
            value={roundForm.name}
            onChange={(e) => setRoundForm({ ...roundForm, name: e.currentTarget.value })}
          />
          <Divider />
          <Text fw={700}>Question delivery and answer rules</Text>
          <Grid>
            <Grid.Col span={6}>
              <Select
                label="Round format"
                searchable
                data={roundFormatOptions}
                value={roundForm.format}
                onChange={(value) => value && setRoundForm({ ...roundForm, format: value })}
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <Select
                label="Question category mix"
                data={[{ value: 'mixed', label: 'Mixed categories' }, { value: 'category_based', label: 'Category based' }]}
                value={roundForm.questionCategoryMode}
                onChange={(value) => value && setRoundForm({ ...roundForm, questionCategoryMode: value as RoundForm['questionCategoryMode'] })}
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <MultiSelect
                label="Question bank categories"
                description="Choose General Knowledge to use GK questions, or select other bank categories."
                data={['subject_wise', 'general_knowledge', 'computer_technology', 'sports', 'religion_culture', 'health_environment'].map((value) => ({ value, label: pretty(value) }))}
                value={roundForm.questionCategories}
                onChange={(questionCategories) => setRoundForm({ ...roundForm, questionCategories })}
                searchable
                clearable
              />
            </Grid.Col>
            <Grid.Col span={12}>
              <MultiSelect
                label="General Knowledge topics (optional)"
                description="Filters the General Knowledge question bank by its topic field. Leave empty to include all GK topics."
                data={generalKnowledgeTopics}
                value={roundForm.questionTopics}
                onChange={(questionTopics) => setRoundForm({
                  ...roundForm,
                  questionTopics,
                  questionCategories: questionTopics.length
                    ? Array.from(new Set([...roundForm.questionCategories, 'general_knowledge']))
                    : roundForm.questionCategories,
                  questionCategoryMode: questionTopics.length ? 'category_based' : roundForm.questionCategoryMode,
                })}
                searchable
                clearable
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <Select
                label="Question format"
                data={questionFormatOptions}
                value={roundForm.questionFormat}
                onChange={(value) => value && setRoundForm({ ...roundForm, questionFormat: value })}
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <Select
                label="Answer mechanism"
                data={answerModeOptions}
                value={roundForm.answerMode}
                onChange={(value) => value && setRoundForm({ ...roundForm, answerMode: value })}
              />
            </Grid.Col>
            <Grid.Col span={6}>
              <MultiSelect
                label="Team mechanics"
                description="Optional rules for passing, bouncing, stealing, wagers and lifelines."
                data={teamMechanicOptions}
                value={roundForm.teamMechanics}
                onChange={(teamMechanics) => setRoundForm({ ...roundForm, teamMechanics })}
                searchable
                clearable
              />
            </Grid.Col>
            <Grid.Col span={12}><Divider my="xs" /><Text fw={700} mb="xs">Time and scoring</Text></Grid.Col>
            <Grid.Col span={4}>
              <NumberInput label="Questions" min={0} max={200} value={roundForm.questionCount} onChange={(v) => setRoundForm({ ...roundForm, questionCount: Number(v) || 0 })}/>
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput label="Time per question (sec)" min={1} max={3600} value={roundForm.timeLimitSeconds} onChange={(v) => setRoundForm({ ...roundForm, timeLimitSeconds: Number(v) || 1 })}/>
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput label="Maximum attempts" min={1} max={20} value={roundForm.maxAttempts} onChange={(v) => setRoundForm({ ...roundForm, maxAttempts: Number(v) || 1 })}/>
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput label="Correct points" min={0} max={1000} value={roundForm.correctPoints} onChange={(v) => setRoundForm({ ...roundForm, correctPoints: Number(v) || 0 })}/>
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput label="Wrong-answer penalty" min={0} max={1000} value={roundForm.wrongPenalty} onChange={(v) => setRoundForm({ ...roundForm, wrongPenalty: Number(v) || 0 })}/>
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput label="Time bonus points" min={0} max={1000} value={roundForm.timeBonusPoints} onChange={(v) => setRoundForm({ ...roundForm, timeBonusPoints: Number(v) || 0 })}/>
            </Grid.Col>
            <Grid.Col span={4}>
              <Switch label="Negative marking" checked={roundForm.negativeMarkingEnabled} onChange={(e) => setRoundForm({ ...roundForm, negativeMarkingEnabled: e.currentTarget.checked })}/>
            </Grid.Col>
            <Grid.Col span={4}>
              <Switch label="Allow passing" checked={roundForm.allowPass} onChange={(e) => setRoundForm({ ...roundForm, allowPass: e.currentTarget.checked })}/>
            </Grid.Col>
            <Grid.Col span={4}>
              <Select
                label="Question direction"
                description="Choose whether a passed or unanswered question can move between opponents."
                data={[
                  { value: 'unidirectional', label: 'Unidirectional — one-way only' },
                  { value: 'bidirectional', label: 'Bidirectional — can move both ways' },
                ]}
                value={roundForm.rotationType}
                onChange={(value) => value && setRoundForm({ ...roundForm, rotationType: value as RoundForm['rotationType'] })}
              />
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput label="Pass points" min={0} max={1000} value={roundForm.passPoints} onChange={(v) => setRoundForm({ ...roundForm, passPoints: Number(v) || 0 })}/>
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput label="No-pass points" min={0} max={1000} value={roundForm.noPassPoints} onChange={(v) => setRoundForm({ ...roundForm, noPassPoints: Number(v) || 0 })}/>
            </Grid.Col>
            <Grid.Col span={4}>
              <Switch label="Allow stealing" checked={roundForm.allowSteal} onChange={(e) => setRoundForm({ ...roundForm, allowSteal: e.currentTarget.checked })}/>
            </Grid.Col>
          </Grid>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setRoundOpened(false)}>Cancel</Button>
            <Button onClick={() => void saveRound()} disabled={!roundForm.name.trim()}>Save round</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal opened={participantEvent !== null} onClose={() => setParticipantEvent(null)} title={<Title order={3}>Recommend participants</Title>} centered size="lg">
        <Stack>
          {participantEvent && (
            <Paper withBorder p="sm" radius="md">
              <Group justify="space-between" wrap="wrap">
                <Text fw={600}>{participantEvent.name}</Text>
                <Group gap="xs">
                  <Badge color="gray">{participantEvent.participants.filter((p) => p.status === 'registered').length} recommended</Badge>
                  <Badge color="green">{participantEvent.participants.filter((p) => p.status === 'selected').length} selected</Badge>
                  <Badge color="red">{participantEvent.participants.filter((p) => p.status === 'withdrawn').length} withdrawn</Badge>
                </Group>
              </Group>
              {participantEvent.scope === 'period' && participantEvent.timetableSlot && (
                <Text size="sm" c="dimmed" mt="xs">
                  Timetable assignment: {participantEvent.timetableSlot.dayOfWeek} · Period {participantEvent.timetableSlot.periodNumber} · {participantEvent.timetableSlot.subjectName} · {participantEvent.timetableSlot.className} {participantEvent.timetableSlot.section}
                </Text>
              )}
              {participantEvent.scope === 'period' && !participantEvent.timetableSlot && (
                <Text size="sm" c="red" mt="xs">This period event has no timetable assignment. A teacher recommendation cannot be verified until the event is configured with its correct period.</Text>
              )}
            </Paper>
          )}
          {participantEvent?.participationMode !== 'house' && participantEvent?.type !== 'house' &&
            participantEvent?.participationMode !== 'group' && participantEvent?.type !== 'group' &&
            !['teacher', 'house_coordinator'].includes(user?.role || '') && (
              <Select
                label="Participant type"
                data={[
                  { value: 'student', label: 'Student' },
                  { value: 'house', label: 'Existing house' },
                  { value: 'group', label: 'New group or team' },
                  { value: 'teacher', label: 'Teacher' },
                  { value: 'school', label: 'School' },
                ]}
                value={participantType}
                onChange={(value) => {
                  if (value) {
                    setParticipantType(value);
                    setStudentId(null);
                    setParticipantName('');
                    setParticipantHouseId(null);
                  }
                }}
              />
            )}

          {participantType === 'student' && (
            <>
              {participantEvent?.type !== 'house' && !['teacher', 'house_coordinator'].includes(user?.role || '') && (
                <Select
                  label="Recommend students from"
                  data={[
                    { value: 'class', label: 'Class and section' },
                    { value: 'house', label: 'House' },
                  ]}
                  value={recommendationSource}
                  onChange={(value) => {
                    if (value === 'class' || value === 'house') {
                      setRecommendationSource(value);
                      setStudentId(null);
                      void searchStudents(studentSearch, selectedClassId || undefined, recommendationHouseId || undefined, value);
                    }
                  }}
                />
              )}
              {recommendationSource === 'class' ? (
                <Select
                  label="Class and section"
                  placeholder="Choose a class section"
                  searchable
                  data={classes.map((schoolClass) => ({
                    value: schoolClass._id,
                    label: `${schoolClass.className} ${schoolClass.section} · ${schoolClass.academicYear}`,
                  }))}
                  value={selectedClassId}
                  onChange={(value) => {
                    setSelectedClassId(value);
                    setStudentId(null);
                    void searchStudents(studentSearch, value || undefined, undefined, 'class');
                  }}
                />
              ) : (
                <Select
                  label="House"
                  placeholder="Choose a house"
                  data={houses
                    .filter(
                      (house) =>
                        user?.role !== 'house_coordinator' ||
                        (typeof house.coordinatorId === 'string' ? house.coordinatorId : house.coordinatorId?._id) === user?._id,
                    )
                    .map((house) => ({ value: house._id, label: house.name }))}
                  value={recommendationHouseId}
                  onChange={(value) => {
                    setRecommendationHouseId(value);
                    setStudentId(null);
                    void searchStudents(studentSearch, undefined, value || undefined, 'house');
                  }}
                />
              )}
              {(recommendationSource === 'class' ? Boolean(selectedClassId) : Boolean(recommendationHouseId)) && (
                <Select
                  label="Choose student to recommend"
                  placeholder="Search eligible active students"
                  searchable
                  searchValue={studentSearch}
                  onSearchChange={(value) => {
                    setStudentSearch(value);
                    void searchStudents(value);
                  }}
                  data={students.map((student) => {
                    const classInfo =
                      typeof student.currentClassId === 'object' && student.currentClassId
                        ? ` · ${student.currentClassId.className} ${student.currentClassId.section}`
                        : '';
                    return { value: student._id, label: `${student.firstName} ${student.lastName}${classInfo}` };
                  })}
                  value={studentId}
                  onChange={(value) => value && setStudentId(value)}
                  nothingFoundMessage={loadingStudents ? 'Loading…' : 'No eligible students found. Students already recommended are hidden.'}
                />
              )}
            </>
          )}

          {participantType === 'house' && (
            <Select
              label="House"
              data={houses.map((house) => ({ value: house._id, label: house.name }))}
              value={participantHouseId}
              onChange={(value) => value && setParticipantHouseId(value)}
            />
          )}

          {(participantType === 'group' || participantType === 'teacher' || participantType === 'school') && (
            <TextInput
              label="Participant name"
              placeholder="Enter name or team name"
              value={participantName}
              onChange={(e) => setParticipantName(e.currentTarget.value)}
            />
          )}

          <Text size="sm" c="dimmed">
            New recommendations enter the registered/applicant list. Students already active in this event are hidden; withdrawn students can be recommended again. Use the event roster to select finalists and assign group or house leadership.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setParticipantEvent(null)}>Cancel</Button>
            <Button loading={savingParticipant} onClick={() => void saveParticipant()}>{participantType === 'student' ? 'Recommend student' : 'Add participant'}</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}