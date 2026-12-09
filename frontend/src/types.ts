export type UserRole =
  | 'admin'
  | 'academic_coordinator'
  | 'eca_coordinator'
  | 'academic_head'
  | 'principal'
  | 'exam_coordinator'
  | 'quiz_club_coach'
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
