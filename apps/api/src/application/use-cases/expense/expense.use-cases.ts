import type { AuditLogger } from '../../../domain/audit/ports';
import type { Expense } from '../../../domain/expense/expense';
import type {
  CreateExpenseData,
  ExpenseFilter,
  ExpensePage,
  ExpenseRepository,
  UpdateExpenseData,
} from '../../../domain/expense/ports';
import { Money } from '../../../domain/shared/money';
import { DomainError, NotFoundError } from '../../../domain/shared/errors';

// Casos de uso de gastos (puros). Reciben userId autenticado → aislamiento (FR-002).
export class ExpenseUseCases {
  constructor(
    private readonly repo: ExpenseRepository,
    private readonly audit: AuditLogger,
  ) {}

  list(userId: string, filter: ExpenseFilter): Promise<ExpensePage> {
    return this.repo.list(userId, filter);
  }

  async getById(userId: string, id: string): Promise<Expense> {
    const expense = await this.repo.findById(id, userId);
    if (!expense) {
      throw new NotFoundError('Gasto');
    }
    return expense;
  }

  async create(userId: string, input: Omit<CreateExpenseData, 'userId'>): Promise<Expense> {
    this.assertPositiveAmount(input.amount);
    const expense = await this.repo.create({ ...input, userId });
    await this.audit.record({ userId, action: 'CREATE', entity: 'Expense', entityId: expense.id });
    return expense;
  }

  async update(userId: string, id: string, input: UpdateExpenseData): Promise<Expense> {
    await this.getById(userId, id);
    if (input.amount !== undefined) {
      this.assertPositiveAmount(input.amount);
    }
    const expense = await this.repo.update(id, userId, input);
    await this.audit.record({ userId, action: 'UPDATE', entity: 'Expense', entityId: id });
    return expense;
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.getById(userId, id);
    await this.repo.delete(id, userId);
    await this.audit.record({ userId, action: 'DELETE', entity: 'Expense', entityId: id });
  }

  private assertPositiveAmount(amount: string): void {
    if (!Money.of(amount).isPositive()) {
      throw new DomainError('VALIDATION_ERROR', 'El monto debe ser mayor que 0');
    }
  }
}
