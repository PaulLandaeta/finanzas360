import { z } from 'zod';
import { IncomeSource, PaymentMethod, SubscriptionFrequency, SubscriptionStatus } from '../enums';
import { isoDateSchema, positiveMoneySchema } from './common';

// Contrato compartido de ingresos recurrentes (US11, FR-049–FR-056). La plantilla siembra Income
// en estado PENDING en cada periodo. Reusa SubscriptionFrequency/SubscriptionStatus (data-model.md).
export const createRecurringIncomeSchema = z
  .object({
    source: z.nativeEnum(IncomeSource),
    categoryId: z.string().uuid().optional(),
    amount: positiveMoneySchema,
    description: z.string().optional(),
    paymentMethod: z.nativeEnum(PaymentMethod),
    businessId: z.string().uuid().optional(),
    accountId: z.string().uuid().optional(),
    frequency: z.nativeEnum(SubscriptionFrequency),
    startDate: isoDateSchema,
    endDate: isoDateSchema.optional(),
  })
  .refine((v) => v.endDate === undefined || v.endDate >= v.startDate, {
    message: 'endDate debe ser posterior o igual a startDate',
    path: ['endDate'],
  });
export type CreateRecurringIncomeInput = z.infer<typeof createRecurringIncomeSchema>;

// Edición: solo afecta a generaciones futuras (FR-053). Todos los campos opcionales.
export const updateRecurringIncomeSchema = z.object({
  source: z.nativeEnum(IncomeSource).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  amount: positiveMoneySchema.optional(),
  description: z.string().nullable().optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  businessId: z.string().uuid().nullable().optional(),
  accountId: z.string().uuid().nullable().optional(),
  frequency: z.nativeEnum(SubscriptionFrequency).optional(),
  startDate: isoDateSchema.optional(),
  endDate: isoDateSchema.nullable().optional(),
});
export type UpdateRecurringIncomeInput = z.infer<typeof updateRecurringIncomeSchema>;

export const recurringIncomeResponseSchema = z.object({
  id: z.string().uuid(),
  source: z.nativeEnum(IncomeSource),
  categoryId: z.string().uuid().nullable(),
  amount: z.string(),
  currency: z.string(),
  description: z.string().nullable(),
  paymentMethod: z.nativeEnum(PaymentMethod),
  businessId: z.string().uuid().nullable(),
  accountId: z.string().uuid().nullable(),
  frequency: z.nativeEnum(SubscriptionFrequency),
  startDate: z.string(),
  endDate: z.string().nullable(),
  nextRunDate: z.string(),
  lastGeneratedDate: z.string().nullable(),
  status: z.nativeEnum(SubscriptionStatus),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type RecurringIncomeResponse = z.infer<typeof recurringIncomeResponseSchema>;
