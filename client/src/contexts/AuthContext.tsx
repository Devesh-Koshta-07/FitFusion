import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import api, { API_BASE_URL, setAccessToken } from '@/lib/api';
import { requestGoogleProfile } from '@/lib/google';

interface User {
  id: string;
  email: string;
  phone?: string;
  firstName: string;
  lastName: string;
  role: 'member' | 'trainer' | 'admin';
  avatar?: string;
  authProvider: 'local' | 'google';
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  loginWithGoogle: (sourcePath?: string) => Promise<void>;
  logout: () => Promise<void>;
}

interface RegisterData {
  email: string;
  phone: string;
  password: string;
  firstName: string;
  lastName: string;
}

interface AuthSuccessResponse {
  accessToken: string;
  user: User;
}

type UserResponse = User | { user: User };

const AuthContext = createContext<AuthContextType | null>(null);

function extractUser(payload: UserResponse): User {
  if ('user' in payload) {
    return payload.user;
  }

  return payload;
}

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const applyAuthResponse = useCallback((data: AuthSuccessResponse) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
  }, []);

  useEffect(() => {
    const tryRefresh = async () => {
      try {
        const { data } = await api.post('/auth/refresh');
        setAccessToken(data.accessToken);

        const profileRes = await api.get<UserResponse>('/me');
        setUser(extractUser(profileRes.data));
      } catch {
        setAccessToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    void tryRefresh();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post<AuthSuccessResponse>('/auth/login', { email, password });
    applyAuthResponse(data);
  }, [applyAuthResponse]);

  const register = useCallback(async (registerData: RegisterData) => {
    const { data } = await api.post<AuthSuccessResponse>('/auth/register', registerData);
    applyAuthResponse(data);
  }, [applyAuthResponse]);

  const loginWithGoogle = useCallback(async (_sourcePath = '/login') => {
    if (!GOOGLE_CLIENT_ID) {
      throw new Error('Google sign-in is not configured on the client. Restart the app after updating environment variables.');
    }

    const profile = await requestGoogleProfile(GOOGLE_CLIENT_ID);
    const { data } = await api.post<AuthSuccessResponse>('/auth/google', { profile });
    applyAuthResponse(data);
  }, [applyAuthResponse]);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
