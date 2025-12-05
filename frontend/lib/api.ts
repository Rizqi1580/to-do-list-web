import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export interface User {
  id: number;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface Todo {
  id: number;
  title: string;
  description?: string | null;
  isDone: boolean;
  createdAt: string;
  updatedAt: string;
  userId: number;
}

export const authApi = {
  register: (payload: { email: string; password: string }) =>
    api.post('/auth/register', payload).then((r) => r.data),
  login: (payload: { email: string; password: string }) =>
    api.post('/auth/login', payload).then((r) => r.data),
};

export const todoApi = {
  create: (payload: { title: string; description?: string }) =>
    api.post<Todo>('/todos', payload).then((r) => r.data),
  getAll: () => api.get<Todo[]>('/todos').then((r) => r.data),
  getOne: (id: number) => api.get<Todo>(`/todos/${id}`).then((r) => r.data),
  update: (id: number, payload: Partial<{ title: string; description: string; isDone: boolean }>) =>
    api.put<Todo>(`/todos/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/todos/${id}`).then((r) => r.data),
};

export default api;