import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../api/client';
import { User, WorkerProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  workerProfile: WorkerProfile | null;
  loading: boolean;
  refreshMe: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<User>;
  registerWorker: (payload: Record<string, unknown>) => Promise<User>;
  registerCustomer: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setWorkerProfile(null);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest<{
        user: User;
        workerProfile: WorkerProfile | null;
      }>('/api/v1/auth/me');
      setUser(data.user);
      setWorkerProfile(data.workerProfile);
    } catch {
      setStoredToken(null);
      setUser(null);
      setWorkerProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshMe();
  }, []);

  const login = async (identifier: string, password: string) => {
    const data = await apiRequest<{ user: User; token: string }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setStoredToken(data.token);
    await refreshMe();
    return data.user;
  };

  const registerWorker = async (payload: Record<string, unknown>) => {
    const data = await apiRequest<{ user: User; token: string }>('/api/v1/auth/register/worker', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(data.token);
    await refreshMe();
    return data.user;
  };

  const registerCustomer = async (payload: Record<string, unknown>) => {
    const data = await apiRequest<{ user: User; token: string }>(
      '/api/v1/auth/register/customer',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    setStoredToken(data.token);
    await refreshMe();
    return data.user;
  };

  const logout = async () => {
    try {
      await apiRequest('/api/v1/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    setStoredToken(null);
    setUser(null);
    setWorkerProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        workerProfile,
        loading,
        refreshMe,
        login,
        registerWorker,
        registerCustomer,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
