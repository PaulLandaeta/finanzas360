import { IncomeSource } from '@finanzas360/shared';

export type IncomeNature = 'personal' | 'labor' | 'business';

// Deriva la naturaleza del ingreso desde su fuente (FR-017, Assumption de la spec):
// docencia/freelance = laboral; tiendas/emprendimientos = negocio; resto = personal.
export function natureOfSource(source: IncomeSource): IncomeNature {
  switch (source) {
    case IncomeSource.TEACHING:
    case IncomeSource.FREELANCE:
      return 'labor';
    case IncomeSource.STORE:
    case IncomeSource.BUSINESS:
      return 'business';
    default:
      return 'personal';
  }
}
