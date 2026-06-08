import { z } from 'zod';

// Dinero como string decimal exacto (nunca float). Coincide con el contrato OpenAPI.
export const moneySchema = z
  .string()
  .regex(/^-?\d+(\.\d{1,2})?$/, 'Monto debe ser decimal con hasta 2 decimales (string)');

export const positiveMoneySchema = moneySchema.refine(
  (v) => Number(v) > 0,
  'El monto debe ser mayor que 0',
);

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha debe tener formato YYYY-MM-DD');

export const periodSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
});
export type Period = z.infer<typeof periodSchema>;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export function pageSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    data: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  });
}

// Envoltura de error uniforme (coincide con contracts/README.md).
export const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.unknown()).optional(),
  }),
});
export type ApiError = z.infer<typeof errorSchema>;
