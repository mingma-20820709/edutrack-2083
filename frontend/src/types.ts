export type UserRole = 'admin' | 'teacher' | 'student' | 'parent';

export interface User {
  _id: string;
  id?: string;
  email?: string;
  username?: string;
  role: UserRole;
  isActive: boolean;
  isEmailVerified?: boolean;
  mustChangePassword?: boolean;
  createdAt?: string;
}

export interface Student {
  _id: string;
  admissionNumber: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  gender?: 'male' | 'female' | 'other';
  dateOfBirth?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  address?: string;
  currentClassId?: { _id: string; className: string; section: string } | string;
  status: 'active' | 'inactive' | 'transferred' | 'graduated';
  admissionDate?: string;
  userId?: { _id: string; username?: string; email?: string; isActive: boolean };
  parentLinks?: unknown[];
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
