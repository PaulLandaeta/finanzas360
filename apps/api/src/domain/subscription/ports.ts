import type { PaymentMethod, SubscriptionFrequency, SubscriptionStatus } from '@finanzas360/shared';
import type { Subscription } from './subscription';

export const SUBSCRIPTION_REPOSITORY = 'SUBSCRIPTION_REPOSITORY';

export interface CreateSubscriptionData {
  userId: string;
  name: string;
  category: string | null;
  amount: string;
  frequency: SubscriptionFrequency;
  nextPaymentDate: Date;
  paymentMethod: PaymentMethod;
  status: SubscriptionStatus;
}

export interface UpdateSubscriptionData {
  name?: string;
  category?: string | null;
  amount?: string;
  frequency?: SubscriptionFrequency;
  nextPaymentDate?: Date;
  paymentMethod?: PaymentMethod;
  status?: SubscriptionStatus;
}

export interface UpcomingPayment {
  id: string;
  name: string;
  amount: string;
  monthlyCost: string;
  frequency: SubscriptionFrequency;
  nextPaymentDate: Date;
}

export interface SubscriptionSummary {
  monthlyTotal: string;
  activeCount: number;
  byFrequency: { frequency: SubscriptionFrequency; monthlyTotal: string }[];
  upcoming: UpcomingPayment[];
}

export interface SubscriptionRepository {
  list(userId: string): Promise<Subscription[]>;
  findById(id: string, userId: string): Promise<Subscription | null>;
  create(data: CreateSubscriptionData): Promise<Subscription>;
  update(id: string, userId: string, data: UpdateSubscriptionData): Promise<Subscription>;
  delete(id: string, userId: string): Promise<void>;
}
