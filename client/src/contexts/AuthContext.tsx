import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import api, { API_BASE_URL, setAccessToken } from '@/lib/api';
import { requestGoogleProfile } from '@/lib/google';
import type { Membership } from '@/lib/storefront';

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

interface AuthResult {
  user: User;
  hasActiveMembership: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasActiveMembership: boolean;
  membershipResolved: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (data: RegisterData) => Promise<AuthResult>;
  loginWithGoogle: (sourcePath?: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  refreshMembershipAccess: () => Promise<boolean>;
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
type MembershipResponse = { membership: Membership | null };

const AuthContext = createContext<AuthContextType | null>(null);
const ACTIVE_MEMBERSHIP_STATUSES = new Set(['active', 'trial']);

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
  const [hasActiveMembership, setHasActiveMembership] = useState(false);
  const [membershipResolved, setMembershipResolved] = useState(false);

  const fetchMembershipAccess = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setHasActiveMembership(false);
      setMembershipResolved(true);
      return false;
    }

    if (nextUser.role === 'admin') {
      setHasActiveMembership(true);
      setMembershipResolved(true);
      return true;
    }

    setMembershipResolved(false);

    try {
      const { data } = await api.get<MembershipResponse>('/membership/mine');
      const isActive = Boolean(data.membership && ACTIVE_MEMBERSHIP_STATUSES.has(data.membership.status));
      setHasActiveMembership(isActive);
      return isActive;
    } catch {
      setHasActiveMembership(false);
      return false;
    } finally {
      setMembershipResolved(true);
    }
  }, []);

  const applyAuthResponse = useCallback(async (data: AuthSuccessResponse) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
    const nextMembershipState = await fetchMembershipAccess(data.user);
    return { user: data.user, hasActiveMembership: nextMembershipState };
  }, [fetchMembershipAccess]);

  useEffect(() => {
    const tryRefresh = async () => {
      try {
        const { data } = await api.post('/auth/refresh');
        setAccessToken(data.accessToken);

        const profileRes = await api.get<UserResponse>('/me');
        const nextUser = extractUser(profileRes.data);
        setUser(nextUser);
        await fetchMembershipAccess(nextUser);
      } catch {
        setAccessToken(null);
        setUser(null);
        setHasActiveMembership(false);
        setMembershipResolved(true);
      } finally {
        setIsLoading(false);
      }
    };

    void tryRefresh();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post<AuthSuccessResponse>('/auth/login', { email, password });
    return applyAuthResponse(data);
  }, [applyAuthResponse]);

  const register = useCallback(async (registerData: RegisterData) => {
    const { data } = await api.post<AuthSuccessResponse>('/auth/register', registerData);
    return applyAuthResponse(data);
  }, [applyAuthResponse]);

  const loginWithGoogle = useCallback(async (_sourcePath = '/login') => {
    if (!GOOGLE_CLIENT_ID) {
      throw new Error('Google sign-in is not configured on the client. Restart the app after updating environment variables.');
    }

    const profile = await requestGoogleProfile(GOOGLE_CLIENT_ID);
    const { data } = await api.post<AuthSuccessResponse>('/auth/google', { profile });
    return applyAuthResponse(data);
  }, [applyAuthResponse]);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    setAccessToken(null);
    setUser(null);
    setHasActiveMembership(false);
    setMembershipResolved(false);
  }, []);

  const refreshMembershipAccess = useCallback(async () => {
    return fetchMembershipAccess(user);
  }, [fetchMembershipAccess, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        hasActiveMembership,
        membershipResolved,
        login,
        register,
        loginWithGoogle,
        logout,
        refreshMembershipAccess,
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
