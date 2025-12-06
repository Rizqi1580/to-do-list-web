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

function buildParams(page: number, limit: number, filters?: Record<string, any>) {
  const params: Record<string, any> = { page, limit };

  if (!filters) return params;

  Object.entries(filters).forEach(([key, value]) => {
    // skip undefined, null or empty string
    if (value === undefined || value === null) return;
    if (typeof value === 'string' && value.trim() === '') return;

    // if value is a Date object, convert to ISO
    if (value instanceof Date) {
      params[key] = value.toISOString();
      return;
    }

    // if value looks like an input date (e.g., '2025-12-07T06:00'), try to create a valid ISO
    if (typeof value === 'string') {
      // some callers may pass datetime-local without seconds; try to normalize
      const d = new Date(value);
      if (!Number.isNaN(d.getTime())) {
        params[key] = d.toISOString();
        return;
      }
    }

    // default: pass value as-is
    params[key] = value;
  });

  return params;
}

export const todoApi = {
  create: (payload) => api.post('/todos', payload).then((r) => r.data),

  // page:number, limit:number, filters?: object
  getAll: (page = 1, limit = 10, filters?: Record<string, any>) =>
    api
      .get('/todos', { params: buildParams(page, limit, filters) })
      .then((r) => r.data),

  getOne: (id: number) => api.get(`/todos/${id}`).then((r) => r.data),
  update: (id: number, payload) => api.put(`/todos/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/todos/${id}`).then((r) => r.data),
};

export default api;