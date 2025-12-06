import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001';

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

export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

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
  priority: Priority;
  dueDate?: string | null;
  category?: string | null;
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
  create: (payload: {
    title: string;
    description?: string;
    priority?: Priority;
    dueDate?: string;
    category?: string;
  }) => api.post<Todo>('/todos', payload).then((r) => r.data),

  // now returns { data: Todo[], meta: { total, page, limit } }
  getAll: (page = 1, limit = 10) =>
    api.get<{ data: Todo[]; meta: { total: number; page: number; limit: number } }>(
      `/todos?page=${page}&limit=${limit}`,
    ).then((r) => r.data),

  getOne: (id: number) => api.get<Todo>(`/todos/${id}`).then((r) => r.data),

  update: (
    id: number,
    payload: Partial<{
      title: string;
      description: string;
      isDone: boolean;
      priority: Priority;
      dueDate: string;
      category: string;
    }>,
  ) => api.put<Todo>(`/todos/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/todos/${id}`).then((r) => r.data),
};

export default api;