import { z } from 'zod';
import { IncomeSource, IncomeStatus, PaymentMethod } from '../enums';
import { isoDateSchema, positiveMoneySchema } from './common';

// Contrato compartido de ingresos (request). El backend valida con class-validator equivalente.
export const createIncomeSchema = z.object({
  source: z.nativeEnum(IncomeSource),
  categoryId: z.string().uuid().optional(),
  amount: positiveMoneySchema,
  date: isoDateSchema,
  description: z.string().optional(),
  paymentMethod: z.nativeEnum(PaymentMethod),
  status: z.nativeEnum(IncomeStatus),
  businessId: z.string().uuid().optional(),
});
export type CreateIncomeInput = z.infer<typeof createIncomeSchema>;

export const incomeResponseSchema = createIncomeSchema.extend({
  id: z.string().uuid(),
  categoryId: z.string().uuid().nullable(),
  businessId: z.string().uuid().nullable(),
  description: z.string().nullable(),
  currency: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type IncomeResponse = z.infer<typeof incomeResponseSchema>;
