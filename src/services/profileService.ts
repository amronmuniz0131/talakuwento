import axios from 'axios';

const API_URL = '/api/auth';

export interface QuizScore {
  _id: string;
  storyTitle: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  completedAt: string;
}

export interface Profile {
  id: string;
  username: string;
  email: string;
  role: string;
  quizScores: QuizScore[];
}

export const getMyProfile = async (): Promise<Profile> => {
  const token = localStorage.getItem('token');
  const response = await axios.get(`${API_URL}/profile`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const d = response.data;
  return {
    id: d.id ?? d._id,
    username: d.username,
    email: d.email,
    role: d.role,
    quizScores: d.quizScores ?? [],
  };
};
