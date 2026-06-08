import type { AuditLogger } from '../../../domain/audit/ports';
import { isDue, nextRunDate } from '../../../domain/recurring-income/recurrence-rule';
import type { ServiceRepository } from '../../../domain/service/ports';
import type { HouseholdService } from '../../../domain/service/service';
import type { Clock } from '../../../domain/shared/clock';

export interface ServiceGenerationResult {
  servicesProcessed: number;
  paymentsCreated: number;
  failures: number;
}

// Genera un ServicePayment PENDING por cada periodo vencido de cada servicio recurrente (US12).
// El monto es el estimado/fijo (defaultAmount); en servicios variables el usuario lo ajusta al pagar.
// Idempotente (cursor nextDueDate + existsPayment) y con catch-up. Caso de uso puro (Constitución §I).
export class GenerateDueServicePayments {
  constructor(
    private readonly repo: ServiceRepository,
    private readonly audit: AuditLogger,
    private readonly clock: Clock,
  ) {}

  async run(): Promise<ServiceGenerationResult> {
    const today = this.clock.today();
    const due = await this.repo.listDueRecurring(today);

    let paymentsCreated = 0;
    let failures = 0;
    for (const service of due) {
      try {
        paymentsCreated += await this.generateForService(service, today);
      } catch {
        failures += 1;
      }
    }
    return { servicesProcessed: due.length, paymentsCreated, failures };
  }

  private async generateForService(service: HouseholdService, today: Date): Promise<number> {
    // Salvaguarda: sin la config completa no se puede generar.
    if (
      !service.recurring ||
      service.frequency === null ||
      service.startDate === null ||
      service.nextDueDate === null ||
      service.defaultAmount === null
    ) {
      return 0;
    }

    let cursor = service.nextDueDate;
    let created = 0;

    while (isDue(cursor, today, null)) {
      const already = await this.repo.existsPayment(service.id, cursor);
      if (!already) {
        const payment = await this.repo.createPayment({
          serviceId: service.id,
          amount: service.defaultAmount,
          dueDate: cursor,
        });
        await this.audit.record({
          userId: service.userId,
          action: 'CREATE',
          entity: 'ServicePayment',
          entityId: payment.id,
          snapshot: {
            serviceId: service.id,
            amount: payment.amount,
            dueDate: cursor.toISOString().slice(0, 10),
            auto: true,
          },
        });
        created += 1;
      }
      cursor = nextRunDate(cursor, service.frequency, service.startDate);
    }

    if (cursor.getTime() !== service.nextDueDate.getTime()) {
      await this.repo.updateService(service.id, service.userId, { nextDueDate: cursor });
    }
    return created;
  }
}
