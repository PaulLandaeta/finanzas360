import type { BusinessStatus } from '@finanzas360/shared';

export interface Business {
  id: string;
  userId: string;
  name: string;
  type: string;
  description: string | null;
  status: BusinessStatus;
  createdAt: Date;
}
