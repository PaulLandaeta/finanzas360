import type { PaymentMethod, SubscriptionFrequency, SubscriptionStatus } from '@finanzas360/shared';

export interface Subscription {
  id: string;
  userId: string;
  name: string;
  category: string | null;
  amount: string;
  currency: string;
  frequency: SubscriptionFrequency;
  nextPaymentDate: Date;
  paymentMethod: PaymentMethod;
  status: SubscriptionStatus;
  createdAt: Date;
}
