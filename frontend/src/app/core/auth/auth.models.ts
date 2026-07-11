export type UserRole = 'ADMIN' | 'RESPONSABLE_RH';

export type AuthUser = {
  id: string;
  email: string;
  fullName: string | null;
  role: UserRole;
};

export type AuthResponse = {
  accessToken: string;
  user: AuthUser;
};
