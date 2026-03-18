import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import {
  signIn as amplifySignIn,
  signUp as amplifySignUp,
  confirmSignUp as amplifyConfirmSignUp,
  signOut as amplifySignOut,
  resetPassword,
  confirmResetPassword,
  resendSignUpCode,
  getCurrentUser,
  fetchUserAttributes,
} from 'aws-amplify/auth';
import type { User, UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  status: 'loading' | 'unauthenticated' | 'needs_verification' | 'authenticated';
  pendingEmail: string | undefined;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: SignUpParams) => Promise<void>;
  confirmSignUp: (email: string, code: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  confirmForgotPassword: (email: string, code: string, newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
  resendCode: (email: string) => Promise<void>;
}

interface SignUpParams {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  orgName: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthContextValue['status']>('loading');
  const [pendingEmail, setPendingEmail] = useState<string | undefined>(undefined);

  const loadCurrentUser = useCallback(async () => {
    try {
      const currentUser = await getCurrentUser();
      const attrs = await fetchUserAttributes();
      const role = (attrs['custom:role'] ?? 'analyst') as UserRole;
      setUser({
        id: currentUser.userId,
        email: attrs.email ?? '',
        name: attrs.name ?? '',
        role,
        orgId: attrs['custom:orgId'] ?? '',
      });
      setStatus('authenticated');
    } catch {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await amplifySignIn({ username: email, password });
    if (result.isSignedIn) {
      await loadCurrentUser();
    } else {
      throw new Error('Sign in incomplete. Additional steps required.');
    }
  }, [loadCurrentUser]);

  const signUp = useCallback(async ({ email, password, name, role, orgName }: SignUpParams) => {
    await amplifySignUp({
      username: email,
      password,
      options: {
        userAttributes: {
          email,
          name,
          'custom:role': role,
          'custom:orgId': orgName.toLowerCase().replace(/\s+/g, '-'),
        },
      },
    });
    setPendingEmail(email);
    setStatus('needs_verification');
  }, []);

  const confirmSignUp = useCallback(async (email: string, code: string) => {
    await amplifyConfirmSignUp({ username: email, confirmationCode: code });
    setStatus('unauthenticated');
    setPendingEmail(undefined);
  }, []);

  const forgotPassword = useCallback(async (email: string) => {
    await resetPassword({ username: email });
    setPendingEmail(email);
  }, []);

  const confirmForgotPassword = useCallback(async (email: string, code: string, newPassword: string) => {
    await confirmResetPassword({ username: email, confirmationCode: code, newPassword });
  }, []);

  const signOut = useCallback(async () => {
    await amplifySignOut();
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const resendCode = useCallback(async (email: string) => {
    await resendSignUpCode({ username: email });
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      status,
      pendingEmail,
      signIn,
      signUp,
      confirmSignUp,
      forgotPassword,
      confirmForgotPassword,
      signOut,
      resendCode,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
