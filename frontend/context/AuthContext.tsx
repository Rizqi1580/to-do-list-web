'use client';
import React, { createContext, useContext, useEffect, useState } from 'react';

type Role = 'USER' | 'ADMIN';
export interface User {
  id: number;
  email: string;
  role: Role;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string) => Promise<void>;
  logout: () => void;
  setUser: (u: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function decodeToken(token: string): User | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return { id: Number(payload.sub), email: String(payload.email), role: payload.role as Role };
  } catch {
    return null;
  }
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const t = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
      if (t) {
        const u = decodeToken(t);
        if (u) {
          setUser(u);
          setToken(t);
        } else {
          localStorage.removeItem('auth_token');
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  async function login(t: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', t);
    }
    const u = decodeToken(t);
    setUser(u);
    setToken(t);
  }

  function logout() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
    setUser(null);
    setToken(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}