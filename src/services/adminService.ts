import axios from 'axios';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return { headers: { Authorization: `Bearer ${token}` } };
};

const extractError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || 'Request failed';
  }
  return 'Request failed';
};

// ---------- Types (mirror the new backend responses) ----------

export interface AdminDashboardResponse {
  admin: { _id: string; fullName: string; email: string; assignedUserCount: number } | null;
  totalUsers: number;
  activeUsers: number;
  remainingSlots: number;
  totalStoryAttempts: number;
}

export interface StoryResult {
  storyTitle: string;
  category: 'Alamat' | 'Pabula' | 'Epiko' | 'Other' | string;
  attemptNumber: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  completedAt: string;
}

export interface AdminManagedUser {
  id: string;
  userId: string | null;
  fullName: string | null;
  email: string | null;
  isActive: boolean;
  accessCode: string | null;
  admin: { _id: string; fullName: string; email: string } | null;
  storyResults: StoryResult[];
  createdAt: string;
}

export interface AdminUsersResponse {
  totalUsers: number;
  activeUsers: number;
  users: AdminManagedUser[];
}

export interface AccessCode {
  _id: string;
  code: string;
  adminId: { _id: string; fullName: string; email: string } | null;
  usedBy: { _id: string; userId: string; fullName: string } | null;
  isUsed: boolean;
  expiresAt: string | null;
  createdAt: string;
}

export interface AccessCodesResponse {
  count: number;
  accessCodes: AccessCode[];
}

export interface AuthAccount {
  id: string;
  fullName?: string;
  email?: string;
  userId?: string;
  role: string;
}

// ---------- Auth ----------

export const adminLogin = async (email: string, password: string) => {
  try {
    const response = await axios.post('/api/auth/admin/login', { email, password });
    return response.data as { message: string; token: string; account: AuthAccount };
  } catch (error) {
    throw extractError(error);
  }
};

export const userLogin = async (userId: string, password: string) => {
  try {
    const response = await axios.post('/api/auth/user/login', { userId, password });
    return response.data as { message: string; token: string; account: AuthAccount };
  } catch (error) {
    throw extractError(error);
  }
};

export const getMe = async () => {
  try {
    const response = await axios.get('/api/auth/me', getAuthHeaders());
    return response.data as AuthAccount & { assignedUserCount?: number };
  } catch (error) {
    throw extractError(error);
  }
};

// ---------- Admin dashboard / students ----------

export const getAdminDashboard = async (): Promise<AdminDashboardResponse> => {
  try {
    const response = await axios.get('/api/admin/dashboard', getAuthHeaders());
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
};

export const getAdminUsers = async (): Promise<AdminUsersResponse> => {
  try {
    const response = await axios.get('/api/admin/users', getAuthHeaders());
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
};

export const setUserStatus = async (userId: string, isActive: boolean) => {
  try {
    const response = await axios.patch(
      `/api/admin/users/${userId}/status`,
      { isActive },
      getAuthHeaders()
    );
    return response.data as { message: string; user: { id: string; isActive: boolean } };
  } catch (error) {
    throw extractError(error);
  }
};

// ---------- Access codes ----------

export const getAccessCodes = async (): Promise<AccessCodesResponse> => {
  try {
    const response = await axios.get('/api/access-codes', getAuthHeaders());
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
};

export const generateAccessCode = async () => {
  try {
    const response = await axios.post('/api/access-codes/generate', {}, getAuthHeaders());
    return response.data as {
      message: string;
      accessCode: { id: string; code: string; isUsed: boolean; createdAt: string };
    };
  } catch (error) {
    throw extractError(error);
  }
};

// ---------- Story scores (user submits, admin views via /admin/users) ----------

export const submitStoryResult = async (payload: {
  storyTitle: string;
  category?: string;
  score: number;
  totalQuestions: number;
}) => {
  try {
    const response = await axios.post('/api/stories/results', payload, getAuthHeaders());
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
};

// ---------- Shared helpers ----------

export const isTokenError = (error: unknown): boolean => {
  const message = typeof error === 'string' ? error : '';
  return (
    message.includes('Invalid or expired token') ||
    message.includes('Authentication required') ||
    message.includes('Account not found or inactive')
  );
};
