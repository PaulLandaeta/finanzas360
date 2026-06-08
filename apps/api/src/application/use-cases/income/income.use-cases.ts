import { IncomeStatus } from '@finanzas360/shared';
import type { AuditLogger } from '../../../domain/audit/ports';
import type { Income } from '../../../domain/income/income';
import type {
  CreateIncomeData,
  IncomeFilter,
  IncomePage,
  IncomeRepository,
  UpdateIncomeData,
} from '../../../domain/income/ports';
import type { SettingsRepository } from '../../../domain/settings/ports';
import { isSupportedCurrency, toBob } from '../../../domain/shared/currency';
import { Money } from '../../../domain/shared/money';
import { DomainError, NotFoundError } from '../../../domain/shared/errors';

// Resultado de listado enriquecido con la conversión a BOB al tipo de cambio actual.
export interface IncomeListResult extends IncomePage {
  totalAmountBob: string;
  usdRate: string;
}

// Casos de uso de ingresos (puros). Reciben userId autenticado → aislamiento (FR-002).
export class IncomeUseCases {
  constructor(
    private readonly repo: IncomeRepository,
    private readonly audit: AuditLogger,
    private readonly settings: SettingsRepository,
  ) {}

  async list(userId: string, filter: IncomeFilter): Promise<IncomeListResult> {
    const [page, { usdRate }] = await Promise.all([
      this.repo.list(userId, filter),
      this.settings.get(userId),
    ]);
    // Total consolidado en BOB: cada moneda se convierte al tipo de cambio actual.
    const totalBob = page.totalsByCurrency.reduce(
      (acc, t) => acc.add(toBob(t.total, t.currency, usdRate)),
      Money.zero(),
    );
    return { ...page, totalAmountBob: totalBob.toString(), usdRate };
  }

  async getById(userId: string, id: string): Promise<Income> {
    const income = await this.repo.findById(id, userId);
    if (!income) {
      throw new NotFoundError('Ingreso');
    }
    return income;
  }

  async create(userId: string, input: Omit<CreateIncomeData, 'userId'>): Promise<Income> {
    this.assertPositiveAmount(input.amount);
    this.assertCurrency(input.currency);
    const income = await this.repo.create({ ...input, userId });
    await this.audit.record({ userId, action: 'CREATE', entity: 'Income', entityId: income.id });
    return income;
  }

  async update(userId: string, id: string, input: UpdateIncomeData): Promise<Income> {
    await this.getById(userId, id);
    if (input.amount !== undefined) {
      this.assertPositiveAmount(input.amount);
    }
    if (input.currency !== undefined) {
      this.assertCurrency(input.currency);
    }
    const income = await this.repo.update(id, userId, input);
    await this.audit.record({ userId, action: 'UPDATE', entity: 'Income', entityId: id });
    return income;
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.getById(userId, id);
    await this.repo.delete(id, userId);
    await this.audit.record({ userId, action: 'DELETE', entity: 'Income', entityId: id });
  }

  async markReceived(userId: string, id: string): Promise<Income> {
    await this.getById(userId, id);
    const income = await this.repo.update(id, userId, { status: IncomeStatus.RECEIVED });
    await this.audit.record({
      userId,
      action: 'UPDATE',
      entity: 'Income',
      entityId: id,
      snapshot: { status: IncomeStatus.RECEIVED },
    });
    return income;
  }

  private assertPositiveAmount(amount: string): void {
    if (!Money.of(amount).isPositive()) {
      throw new DomainError('VALIDATION_ERROR', 'El monto debe ser mayor que 0');
    }
  }

  private assertCurrency(currency: string): void {
    if (!isSupportedCurrency(currency)) {
      throw new DomainError('VALIDATION_ERROR', 'Moneda no soportada (use BOB o USD)');
    }
  }
}
