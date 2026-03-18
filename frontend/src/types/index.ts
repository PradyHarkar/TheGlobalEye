export type UserRole = 'analyst' | 'commander' | 'actioner';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  orgId: string;
}

export interface AuthState {
  user: User | null;
  status: 'loading' | 'unauthenticated' | 'needs_verification' | 'authenticated';
  pendingEmail?: string;
}
