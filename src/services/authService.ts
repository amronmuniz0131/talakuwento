import axios from 'axios';

// Use environment variable for API URL or default to localhost
const API_URL = '/api';

const extractError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || 'Request failed';
  }
  return 'Request failed';
};

export const login = async (email: string, password: string) => {
  try {
    const response = await axios.post(`${API_URL}/auth/admin/login`, { email, password });
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
};

export const userLogin = async (userId: string, password: string) => {
  try {
    const response = await axios.post(`${API_URL}/auth/user/login`, { userId, password });
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
};

export const saveQuizScore = async (storyTitle: string, score: number, totalQuestions: number) => {
  try {
    const token = localStorage.getItem('token');
    const config = {
      headers: {
        Authorization: `Bearer ${token}`
      }
    };
    const response = await axios.post(`${API_URL}/stories/results`, { storyTitle, score, totalQuestions }, config);
    return response.data;
  } catch (error) {
    throw extractError(error);
  }
};
