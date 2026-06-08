import type { AuditLogger } from '../../../domain/audit/ports';
import type { Debt } from '../../../domain/debt/debt';
import type { DebtRepository } from '../../../domain/debt/ports';
import { isDue, nextRunDate } from '../../../domain/recurring-income/recurrence-rule';
import type { Clock } from '../../../domain/shared/clock';

export interface DebtGenerationResult {
  debtsProcessed: number;
  installmentsCreated: number;
  failures: number;
}

// Genera la cuota (DebtPayment PENDING) de cada periodo vencido, hasta completar el nº de cuotas
// (US13). Idempotente (cursor + existsPayment) y con catch-up. Caso de uso puro (Constitución §I).
export class GenerateDueDebtInstallments {
  constructor(
    private readonly repo: DebtRepository,
    private readonly audit: AuditLogger,
    private readonly clock: Clock,
  ) {}

  async run(): Promise<DebtGenerationResult> {
    const today = this.clock.today();
    const due = await this.repo.listDue(today);

    let installmentsCreated = 0;
    let failures = 0;
    for (const debt of due) {
      try {
        installmentsCreated += await this.generateForDebt(debt, today);
      } catch {
        failures += 1;
      }
    }
    return { debtsProcessed: due.length, installmentsCreated, failures };
  }

  private async generateForDebt(debt: Debt, today: Date): Promise<number> {
    let cursor = debt.nextDueDate;
    let count = await this.repo.countPayments(debt.id);
    let created = 0;

    // Genera cuotas vencidas, pero nunca más que el nº total de cuotas pactadas.
    while (isDue(cursor, today, null) && count < debt.installments) {
      const already = await this.repo.existsPayment(debt.id, cursor);
      if (!already) {
        const payment = await this.repo.createPayment({
          debtId: debt.id,
          amount: debt.installmentAmount,
          dueDate: cursor,
        });
        await this.audit.record({
          userId: debt.userId,
          action: 'CREATE',
          entity: 'DebtPayment',
          entityId: payment.id,
          snapshot: {
            debtId: debt.id,
            amount: payment.amount,
            dueDate: cursor.toISOString().slice(0, 10),
            auto: true,
          },
        });
        created += 1;
      }
      count += 1;
      cursor = nextRunDate(cursor, debt.frequency, debt.startDate);
    }

    if (cursor.getTime() !== debt.nextDueDate.getTime()) {
      await this.repo.update(debt.id, debt.userId, { nextDueDate: cursor });
    }
    return created;
  }
}
