export type UserRole =
  | 'platform_admin'
  | 'admin'
  | 'academic_coordinator'
  | 'eca_coordinator'
  | 'academic_head'
  | 'principal'
  | 'exam_coordinator'
  | 'quiz_club_coach'
  | 'quiz_coordinator'
  | 'quiz_organizer'
  | 'house_coordinator'
  | 'dance_coach'
  | 'sports_coach'
  | 'level_coordinator'
  | 'manager'
  | 'teacher'
  | 'student'
  | 'parent';

export interface User {
  _id: string;
  id?: string;
  email?: string;
  username?: string;
  displayName?: string;
  displayNameNepali?: string;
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
  role: UserRole;
  attendanceLevel?: 'nursery_to_3' | 'grades_4_to_7' | 'grades_8_to_10';
  isActive: boolean;
  isEmailVerified?: boolean;
  mustChangePassword?: boolean;
  profileImage?: string;
  createdAt?: string;
}

export interface Student {
  _id: string;
  admissionNumber: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  nameNepali?: string;
  gender?: 'male' | 'female' | 'other';
  dateOfBirth?: string;
  guardianName?: string;
  guardianNameNepali?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  address?: string;
  bloodGroup?: string;
  hobbies?: string;
  physicalConditions?: string;
  mentalHealthConditions?: string;
  permanentAddress?: string;
  temporaryAddress?: string;
  livesWith?: string;
  currentClassId?: { _id: string; className: string; section: string; academicYear?: string } | string | null;
  houseId?: { _id: string; name: string; color: string } | string | null;
  rollNumber?: number;
  status: 'active' | 'inactive' | 'transferred' | 'graduated';
  admissionDate?: string;
  profileImage?: string;
  userId?: { _id: string; username?: string; email?: string; isActive: boolean };
}

export interface SchoolClass {
  _id: string;
  className: string;
  section: string;
  academicYear: string;
  classTeacherId?: string | { _id: string; displayName?: string; username?: string } | null;
  roomNumber?: string;
  description?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface FeeCharge {
  _id: string;
  studentId: string;
  category: 'monthly_fee' | 'admission_fee' | 'pencil' | 'belt' | 'dress' | 'book' | 'transport' | 'other';
  month?: string;
  amount: number;
  paidAmount: number;
  status: 'due' | 'partial' | 'paid';
  description?: string;
  dueDate?: string;
}

export interface FeePayment {
  _id: string;
  feeId: string;
  amount: number;
  paidAt: string;
  paymentMethod?: string;
  receiptNumber?: string;
  remarks?: string;
  receivedBy?: string | { displayName?: string; username?: string };
}

export type QuestionType =
  | 'mcq'
  | 'single_choice'
  | 'multiple_choice'
  | 'true_false'
  | 'fill_blank'
  | 'short_answer'
  | 'essay'
  | 'image_based'
  | 'audio_based'
  | 'video_based'
  | 'matching'
  | 'numerical';

export type QuestionLanguage = 'english' | 'nepali' | 'bilingual';
export type QuestionDifficulty = 'easy' | 'medium' | 'hard' | 'mixed';
export type QuestionCategory =
  | 'subject_wise'
  | 'general_knowledge'
  | 'computer_technology'
  | 'sports'
  | 'religion_culture'
  | 'health_environment';
export type QuestionVisibility = 'private' | 'school_wide' | 'event_specific';
export type QuestionApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export interface QuestionOption {
  text: string;
  textNepali?: string;
  isCorrect?: boolean;
}

export interface QuestionRevision {
  version: number;
  text: string;
  textNepali?: string;
  type: QuestionType;
  options?: QuestionOption[];
  correctAnswer: string;
  correctAnswerNepali?: string;
  explanation?: string;
  explanationNepali?: string;
  marks: number;
  negativeMarks: number;
  editedBy?: string;
  editedAt: string;
  note?: string;
}

export interface Question {
  _id: string;
  schoolId: string;
  text: string;
  textNepali?: string;
  type: QuestionType;
  options?: QuestionOption[];
  correctAnswer: string;
  correctAnswerNepali?: string;
  explanation?: string;
  explanationNepali?: string;
  category?: QuestionCategory;
  subject: string;
  classLevel: string;
  topic?: string;
  difficulty: QuestionDifficulty;
  language: QuestionLanguage;
  marks?: number;
  negativeMarks?: number;
  timeLimitSeconds?: number;
  mediaUrl?: string;
  mediaType?: 'image' | 'audio' | 'video';
  visibility?: QuestionVisibility;
  eventId?: string;
  isApproved: boolean;
  approvalStatus?: QuestionApprovalStatus;
  rejectionReason?: string;
  sharingStatus?: 'pending' | 'approved' | 'rejected';
  sharingReviewNote?: string;
  sharingReviewedAt?: string;
  version?: number;
  revisions?: QuestionRevision[];
  approvedBy?: string | { _id: string; displayName?: string; username?: string };
  approvedAt?: string;
  createdBy: string | { _id: string; displayName?: string; username?: string };
  createdAt?: string;
  updatedAt?: string;
}

export interface QuestionForm {
  text: string;
  textNepali: string;
  type: QuestionType;
  options: QuestionOption[];
  correctAnswer: string;
  correctAnswerNepali: string;
  explanation: string;
  explanationNepali: string;
  category: QuestionCategory;
  subject: string;
  classLevel: string;
  topic: string;
  difficulty: QuestionDifficulty;
  language: QuestionLanguage;
  marks: number;
  negativeMarks: number;
  timeLimitSeconds: number | '';
  mediaUrl: string;
  mediaType: 'image' | 'audio' | 'video' | '';
  visibility: QuestionVisibility;
}

export type QuizProgrammeType = 'subject_classroom' | 'class_house' | 'competition_event';
export type QuizPurpose = 'subject' | 'gk_growth';
export type QuizParticipationMode = 'individual' | 'team' | 'house' | 'group';
export type QuizStatus = 'draft' | 'scheduled' | 'live' | 'paused' | 'completed' | 'cancelled';
export type QuizDeliveryMode = 'self_paced' | 'host_controlled';

export interface QuizQuestionSnapshot {
  questionId: string;
  order: number;
  marks: number;
  negativeMarks: number;
  timeLimitSeconds?: number;
  text: string;
  textNepali?: string;
  source?: 'academic_bank' | 'shared_academic' | 'independent_gk';
  type: QuestionType;
  options?: QuestionOption[];
  correctAnswer?: string;
  correctAnswerNepali?: string;
  explanation?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'audio' | 'video';
  subject?: string;
  topic?: string;
  difficulty?: string;
}

export interface Quiz {
  _id: string;
  title: string;
  description?: string;
  programmeType: QuizProgrammeType;
  purpose?: QuizPurpose;
  questionSource?: 'academic_bank' | 'shared_academic' | 'independent_gk';
  participationMode: QuizParticipationMode;
  noOfRounds?: number;
  selectionDate?: string;
  finalCompetitionDate?: string;
  rotationType?: 'unidirectional' | 'bidirectional';
  roundFormat?: string;
  questionFormat?: string;
  answerMode?: string;
  roundQuestionLimit?: number;
  roundTimeLimitSeconds?: number;
  questionCategoryMode?: 'category_based' | 'mixed';
  questionCategories?: QuestionCategory[];
  subject?: string;
  classId?: { _id: string; className: string; section: string; academicYear?: string } | string;
  className?: string;
  section?: string;
  adminException?: boolean;
  eventId?: { _id: string; name: string; type: string; status: string } | string;
  roundName?: string;
  houseIds?: Array<{ _id: string; name: string; color: string } | string>;
  groupIds?: Array<{ _id: string; name: string; color: string } | string>;
  organizerIds?: Array<{ _id: string; displayName?: string; username?: string; role?: string } | string>;
  durationMinutes: number;
  perQuestionSeconds: number;
  audienceAnswerSeconds?: number;
  totalMarks: number;
  passingMarks: number;
  negativeMarkingEnabled: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showLeaderboardLive: boolean;
  liveDeliveryMode: QuizDeliveryMode;
  questions: QuizQuestionSnapshot[];
  status: QuizStatus;
  isArchived?: boolean;
  approvalStatus: 'draft' | 'pending' | 'approved' | 'rejected';
  scheduledAt?: string;
  startedAt?: string;
  endedAt?: string;
  attemptCount?: number;
  createdBy?: { _id: string; displayName?: string; username?: string } | string;
  createdAt?: string;
}

export interface QuizAttemptAnswer {
  questionId: string;
  answer: string;
  selectedOptions?: string[];
  isCorrect?: boolean;
  marksAwarded: number;
  timeTakenSeconds?: number;
  answeredAt: string;
  feedback?: string;
}

export interface QuizAttempt {
  _id: string;
  quizId: string | Quiz;
  selectionSet?: number;
  participantType: 'student' | 'house' | 'group' | 'team';
  studentId?: { _id: string; firstName: string; middleName?: string; lastName: string; admissionNumber: string } | string;
  houseId?: { _id: string; name: string; color: string } | string;
  groupId?: { _id: string; name: string; color: string } | string;
  participantName: string;
  status: 'registered' | 'in_progress' | 'submitted' | 'graded';
  startedAt: string;
  submittedAt?: string;
  answers: QuizAttemptAnswer[];
  totalScore: number;
  maxScore: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  percentage: number;
  rank?: number;
  passed?: boolean;
}

export interface House {
  _id: string;
  name: string;
  color: 'red' | 'blue' | 'green' | 'yellow';
  code?: string;
  description?: string;
  academicYear?: string;
  minMembers?: number;
  maxMembers?: number;
  studentCount?: number;
  coordinatorId?: { _id: string; displayName?: string; username?: string } | string | null;
  captainId?: { _id: string; firstName: string; lastName: string; admissionNumber: string } | string | null;
  viceCaptainId?: { _id: string; firstName: string; lastName: string; admissionNumber: string } | string | null;
  isActive?: boolean;
}

export interface HouseRecommendation {
  _id: string;
  studentId: { _id: string; firstName: string; middleName?: string; lastName: string; admissionNumber: string } | string;
  houseId: { _id: string; name: string; color: string; maxMembers?: number } | string;
  classId?: { _id: string; className: string; section: string } | string;
  recommendedBy?: { _id: string; displayName?: string; username?: string };
  note?: string;
  status: 'pending' | 'reviewed' | 'approved' | 'rejected';
  rejectionReason?: string;
  createdAt: string;
}

export interface CompetitionGroup {
  _id: string;
  name: string;
  code?: string;
  description?: string;
  color: string;
  eventId?: { _id: string; name: string; type: string; status: string } | string;
  competitionCategory?: string;
  minMembers: number;
  maxMembers: number;
  selectionMethod: 'registration' | 'written_test' | 'teacher_selection';
  tieBreakerRule: 'earliest_submission' | 'higher_accuracy' | 'manual';
  minQualifyingMarks: number;
  autoSelect: boolean;
  isActive: boolean;
  applicants: Array<{
    studentId: string;
    studentName: string;
    className?: string;
    appliedAt: string;
    score?: number;
    accuracy?: number;
    timeTakenSeconds?: number;
    rank?: number;
    status: 'applied' | 'selected' | 'waitlisted' | 'rejected';
    isCaptain?: boolean;
    isViceCaptain?: boolean;
  }>;
}
