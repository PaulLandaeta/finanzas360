import type { SubscriptionStatus } from '@finanzas360/shared';
import type { AuditLogger } from '../../../domain/audit/ports';
import type { Income } from '../../../domain/income/income';
import type { IncomeRepository } from '../../../domain/income/ports';
import type { RecurringIncome } from '../../../domain/recurring-income/recurring-income';
import type {
  CreateRecurringIncomeData,
  RecurringIncomeRepository,
  UpdateRecurringIncomeData,
} from '../../../domain/recurring-income/ports';
import { NotFoundError, ValidationError } from '../../../domain/shared/errors';

const GENERATED_PAGE_SIZE = 100;

function assertValidRange(startDate: Date, endDate: Date | null): void {
  if (endDate !== null && endDate.getTime() < startDate.getTime()) {
    throw new ValidationError('endDate debe ser posterior o igual a startDate', {
      field: 'endDate',
    });
  }
}

// Entrada de creación: el caso de uso deriva nextRunDate (= startDate) y status (= ACTIVE).
export type CreateRecurringIncomeInput = Omit<
  CreateRecurringIncomeData,
  'userId' | 'nextRunDate' | 'status'
>;

// Edición: solo afecta a futuras generaciones (FR-053). No expone nextRunDate/lastGeneratedDate.
export type UpdateRecurringIncomeInput = Omit<
  UpdateRecurringIncomeData,
  'nextRunDate' | 'lastGeneratedDate' | 'status'
>;

export class RecurringIncomeUseCases {
  constructor(
    private readonly repo: RecurringIncomeRepository,
    private readonly incomes: IncomeRepository,
    private readonly audit: AuditLogger,
  ) {}

  list(userId: string, status?: SubscriptionStatus): Promise<RecurringIncome[]> {
    return this.repo.list(userId, status);
  }

  getById(userId: string, id: string): Promise<RecurringIncome> {
    return this.assertExists(userId, id);
  }

  async create(userId: string, input: CreateRecurringIncomeInput): Promise<RecurringIncome> {
    assertValidRange(input.startDate, input.endDate);
    const created = await this.repo.create({
      ...input,
      userId,
      // El cursor arranca en la primera ocurrencia; el cron generará desde aquí (incluye catch-up).
      nextRunDate: input.startDate,
      status: 'ACTIVE',
    });
    await this.audit.record({
      userId,
      action: 'CREATE',
      entity: 'RecurringIncome',
      entityId: created.id,
      snapshot: { source: created.source, amount: created.amount, frequency: created.frequency },
    });
    return created;
  }

  async update(
    userId: string,
    id: string,
    input: UpdateRecurringIncomeInput,
  ): Promise<RecurringIncome> {
    const current = await this.assertExists(userId, id);
    // Validar el rango con el estado combinado (campos no enviados conservan su valor actual).
    const startDate = input.startDate ?? current.startDate;
    const endDate = input.endDate === undefined ? current.endDate : input.endDate;
    assertValidRange(startDate, endDate);
    const updated = await this.repo.update(id, userId, input);
    await this.audit.record({
      userId,
      action: 'UPDATE',
      entity: 'RecurringIncome',
      entityId: id,
      snapshot: { ...input },
    });
    return updated;
  }

  pause(userId: string, id: string): Promise<RecurringIncome> {
    return this.changeStatus(userId, id, 'PAUSED');
  }

  resume(userId: string, id: string): Promise<RecurringIncome> {
    return this.changeStatus(userId, id, 'ACTIVE');
  }

  cancel(userId: string, id: string): Promise<RecurringIncome> {
    // Cancelar deja de generar pero NO borra los ingresos ya creados (FR-054).
    return this.changeStatus(userId, id, 'CANCELLED');
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.assertExists(userId, id);
    await this.audit.record({ userId, action: 'DELETE', entity: 'RecurringIncome', entityId: id });
    // FK onDelete: SetNull → los Income generados conservan su histórico (FR-054).
    await this.repo.delete(id, userId);
  }

  async listGenerated(userId: string, id: string): Promise<Income[]> {
    await this.assertExists(userId, id);
    const page = await this.incomes.list(userId, {
      recurringIncomeId: id,
      page: 1,
      pageSize: GENERATED_PAGE_SIZE,
    });
    return page.data;
  }

  private async changeStatus(
    userId: string,
    id: string,
    status: SubscriptionStatus,
  ): Promise<RecurringIncome> {
    await this.assertExists(userId, id);
    const updated = await this.repo.update(id, userId, { status });
    await this.audit.record({
      userId,
      action: 'UPDATE',
      entity: 'RecurringIncome',
      entityId: id,
      snapshot: { status },
    });
    return updated;
  }

  private async assertExists(userId: string, id: string): Promise<RecurringIncome> {
    const found = await this.repo.findById(id, userId);
    if (!found) {
      throw new NotFoundError('Ingreso recurrente');
    }
    return found;
  }
}
