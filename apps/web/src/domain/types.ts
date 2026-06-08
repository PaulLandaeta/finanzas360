import type { CategoryKind } from '@finanzas360/shared';

export interface User {
  id: string;
  name: string;
  email: string;
  currency: string;
  createdAt: string;
}

export interface AuthResult {
  token: string;
  user: User;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  kind: CategoryKind;
  parentId: string | null;
  createdAt: string;
}
