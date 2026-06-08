import type { AuditLogger } from '../../../domain/audit/ports';
import type { IncomeRepository } from '../../../domain/income/ports';
import type { RecurringIncomeRepository } from '../../../domain/recurring-income/ports';
import type { RecurringIncome } from '../../../domain/recurring-income/recurring-income';
import { isDue, nextRunDate } from '../../../domain/recurring-income/recurrence-rule';
import type { Clock } from '../../../domain/shared/clock';

export interface GenerationResult {
  templatesProcessed: number;
  incomesCreated: number;
  failures: number;
}

// Caso de uso puro (Constitución §I). El cron lo invoca con un Clock real; los tests, con uno fijo.
// Genera un Income PENDING por cada periodo vencido de cada plantilla activa. Idempotente (cursor
// nextRunDate + verificación existsForRecurring) y con catch-up de periodos perdidos (FR-050/FR-051).
export class GenerateDueRecurringIncomes {
  constructor(
    private readonly repo: RecurringIncomeRepository,
    private readonly incomes: IncomeRepository,
    private readonly audit: AuditLogger,
    private readonly clock: Clock,
  ) {}

  async run(): Promise<GenerationResult> {
    const today = this.clock.today();
    const due = await this.repo.listDue(today);

    let incomesCreated = 0;
    let failures = 0;
    for (const tpl of due) {
      try {
        // Aislamiento de fallos: una plantilla que falla no bloquea a las demás.
        incomesCreated += await this.generateForTemplate(tpl, today);
      } catch {
        failures += 1;
      }
    }
    return { templatesProcessed: due.length, incomesCreated, failures };
  }

  private async generateForTemplate(tpl: RecurringIncome, today: Date): Promise<number> {
    let cursor = tpl.nextRunDate;
    let lastGenerated = tpl.lastGeneratedDate;
    let created = 0;

    while (isDue(cursor, today, tpl.endDate)) {
      const already = await this.incomes.existsForRecurring(tpl.id, cursor);
      if (!already) {
        const income = await this.incomes.create({
          userId: tpl.userId,
          source: tpl.source,
          categoryId: tpl.categoryId,
          amount: tpl.amount,
          currency: tpl.currency,
          date: cursor,
          description: tpl.description,
          paymentMethod: tpl.paymentMethod,
          // Decisión confirmada: el ingreso nace PENDING; el usuario confirma la recepción.
          status: 'PENDING',
          businessId: tpl.businessId,
          accountId: tpl.accountId,
          recurringIncomeId: tpl.id,
        });
        // AuditLog del movimiento de dinero generado (FR-055, Constitución §V).
        await this.audit.record({
          userId: tpl.userId,
          action: 'CREATE',
          entity: 'Income',
          entityId: income.id,
          snapshot: {
            amount: income.amount,
            date: cursor.toISOString().slice(0, 10),
            recurringIncomeId: tpl.id,
            auto: true,
          },
        });
        created += 1;
      }
      lastGenerated = cursor;
      cursor = nextRunDate(cursor, tpl.frequency, tpl.startDate);
    }

    // Avanzar el cursor solo si hubo progreso (evita escrituras inútiles).
    const cursorMoved = cursor.getTime() !== tpl.nextRunDate.getTime();
    if (cursorMoved) {
      await this.repo.update(tpl.id, tpl.userId, {
        nextRunDate: cursor,
        lastGeneratedDate: lastGenerated,
      });
    }
    return created;
  }
}
