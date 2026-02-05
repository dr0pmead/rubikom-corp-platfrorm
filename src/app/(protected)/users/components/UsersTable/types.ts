export interface UserListItem {
  userId: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  status: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  login: string;
  email: string;
  isBlocked: boolean;
  isActive: boolean;
  // Enhanced fields
  phone?: string | null;
  position?: string | null;
  department?: string | null;
  birthDate?: string | null;
  hireDate?: string | null;
  gender?: string | null;
  iin?: string | null;
  organization?: string | null;
  division?: string | null;
  customFields?: Record<string, any>;
}

export interface UsersListResponse {
  items: UserListItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
