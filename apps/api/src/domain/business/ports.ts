import type { BusinessStatus } from '@finanzas360/shared';
import type { Business } from './business';

export const BUSINESS_REPOSITORY = 'BUSINESS_REPOSITORY';

export interface CreateBusinessData {
  userId: string;
  name: string;
  type: string;
  description: string | null;
  status: BusinessStatus;
}

export interface UpdateBusinessData {
  name?: string;
  type?: string;
  description?: string | null;
  status?: BusinessStatus;
}

export interface BusinessSummary {
  businessId: string;
  name: string;
  totalIncome: string;
  totalExpense: string;
  profit: string;
}

export interface BusinessRepository {
  list(userId: string): Promise<Business[]>;
  findById(id: string, userId: string): Promise<Business | null>;
  create(data: CreateBusinessData): Promise<Business>;
  update(id: string, userId: string, data: UpdateBusinessData): Promise<Business>;
  delete(id: string, userId: string): Promise<void>;
  countMovements(businessId: string, userId: string): Promise<number>;
  summary(userId: string, businessId: string, month?: number, year?: number): Promise<BusinessSummary | null>;
  comparison(userId: string, month?: number, year?: number): Promise<BusinessSummary[]>;
}
