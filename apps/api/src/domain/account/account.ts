import type { AccountType } from '@finanzas360/shared';

export interface Account {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  currency: string;
  createdAt: Date;
}
