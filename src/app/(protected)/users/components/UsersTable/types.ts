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
}

export interface UsersListResponse {
  items: UserListItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
