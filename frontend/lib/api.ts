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
  name?: string;
  avatar?: string | null;
}

export interface Todo {
  id: number;
  title: string;
  description?: string | null;
  isDone: boolean;
  priority: Priority;
  dueDate?: string | null;
  category?: string | null;
  attachments?: string[]; // ← Array of URLs
  createdAt: string;
  updatedAt: string;
  userId: number;
}

export interface PaginatedTodos {
  data: Todo[];
  meta: { total: number; page: number; limit: number };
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
    if (value === undefined || value === null) return;
    if (typeof value === 'string' && value.trim() === '') return;

    if (value instanceof Date) {
      params[key] = value.toISOString();
      return;
    }

    if (typeof value === 'string') {
      const d = new Date(value);
      if (!Number.isNaN(d.getTime())) {
        params[key] = d.toISOString();
        return;
      }
    }

    params[key] = value;
  });

  return params;
}

export const todoApi = {
  create: (payload: {
    title: string;
    description?: string;
    priority?: Priority;
    dueDate?: string;
    category?: string;
    files?: File[];
  }) => {
    const formData = new FormData();
    formData.append('title', payload.title);
    if (payload.description) formData.append('description', payload.description);
    if (payload.priority) formData.append('priority', payload.priority);
    if (payload.dueDate) formData.append('dueDate', payload.dueDate);
    if (payload.category) formData.append('category', payload.category);

    // Append files
    if (payload.files) {
      payload.files.forEach((file) => {
        formData.append('files', file);
      });
    }

    return api.post('/todos', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },

  getAll: (page = 1, limit = 10, filters?: Record<string, any>) =>
    api
      .get<PaginatedTodos>('/todos', { params: buildParams(page, limit, filters) })
      .then((r) => r.data),

  getOne: (id: number) => api.get(`/todos/${id}`).then((r) => r.data),

  update: (id: number, payload: any) => api.put(`/todos/${id}`, payload).then((r) => r.data),

  remove: (id: number) => api.delete(`/todos/${id}`).then((r) => r.data),

  deleteAttachment: (todoId: number, filename: string) => {
    const name = filename.split('/').pop(); // Get filename from URL
    return api.delete(`/todos/${todoId}/attachment/${name}`).then((r) => r.data);
  },
};

export const userApi = {
  getProfile: () => api.get('/users/me').then((r) => r.data),

  updateName: (name: string) =>
    api.patch('/users/me', { name }).then((r) => r.data),

  changePassword: (oldPassword: string, newPassword: string) =>
    api.patch('/users/me/password', { oldPassword, newPassword }).then((r) => r.data),

  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append('avatar', file);
    return api.post('/users/me/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },

  search: (query: string) => {
    return api.get(`/users/search?q=${encodeURIComponent(query)}`);
  },

  getUserTodos: (userId: number) => {
    return api.get(`/users/${userId}/todos`).then((r) => r.data);
  },
};

export default api;