import axios from 'axios';

const API_URL = '/api';

const extractError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || 'Request failed';
  }
  return 'Request failed';
};

export interface QuizScore {
  storyTitle: string;
  category: string;
  attemptNumber: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  completedAt: string;
}

export interface Profile {
  id: string;
  userId: string;
  fullName: string;
  email: string | null;
  role: string;
  quizScores: QuizScore[];
}

export const getMyProfile = async (): Promise<Profile> => {
  try {
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };
    const [meRes, resultsRes] = await Promise.all([
      axios.get(`${API_URL}/auth/me`, { headers }),
      axios.get(`${API_URL}/stories/my-results`, { headers }).catch(() => ({ data: { results: [] } })),
    ]);
    const me = meRes.data;
    const results: QuizScore[] = (me.role === 'user' ? resultsRes.data.results : []) || [];
    return {
      id: me.id ?? me._id,
      userId: me.userId ?? '',
      fullName: me.fullName ?? '',
      email: me.email ?? null,
      role: me.role,
      quizScores: results,
    };
  } catch (error) {
    throw extractError(error);
  }
};
