import { z } from 'zod';
import { DebtStatus, SubscriptionFrequency } from '../enums';
import { isoDateSchema, positiveMoneySchema } from './common';

// Contrato compartido de deudas/pasivos (US13). La cuota se autogenera como DebtPayment PENDING.
export const createDebtSchema = z.object({
  creditor: z.string().min(1),
  description: z.string().optional(),
  principal: positiveMoneySchema,
  interestRate: z
    .string()
    .regex(/^\d+(\.\d{1,4})?$/, 'interestRate debe ser numérico')
    .optional(),
  installmentAmount: positiveMoneySchema,
  installments: z.number().int().positive(),
  frequency: z.nativeEnum(SubscriptionFrequency).optional(),
  startDate: isoDateSchema,
});
export type CreateDebtInput = z.infer<typeof createDebtSchema>;

export const updateDebtSchema = z.object({
  creditor: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  principal: positiveMoneySchema.optional(),
  interestRate: z
    .string()
    .regex(/^\d+(\.\d{1,4})?$/)
    .nullable()
    .optional(),
  installmentAmount: positiveMoneySchema.optional(),
  installments: z.number().int().positive().optional(),
  frequency: z.nativeEnum(SubscriptionFrequency).optional(),
  startDate: isoDateSchema.optional(),
});
export type UpdateDebtInput = z.infer<typeof updateDebtSchema>;

export const debtResponseSchema = z.object({
  id: z.string().uuid(),
  creditor: z.string(),
  description: z.string().nullable(),
  principal: z.string(),
  currency: z.string(),
  interestRate: z.string().nullable(),
  installmentAmount: z.string(),
  installments: z.number().int(),
  frequency: z.nativeEnum(SubscriptionFrequency),
  startDate: z.string(),
  nextDueDate: z.string(),
  status: z.nativeEnum(DebtStatus),
  outstanding: z.string(),
  paidInstallments: z.number().int(),
});
export type DebtResponse = z.infer<typeof debtResponseSchema>;
