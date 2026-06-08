import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { GenerateDueRecurringIncomes } from '../../application/use-cases/recurring-income/generate-due-recurring-incomes.use-case';

export const GENERATE_DUE_RECURRING_INCOMES = 'GENERATE_DUE_RECURRING_INCOMES';

const CRON_EXPRESSION = process.env.RECURRING_INCOME_CRON ?? '5 0 * * *';
const TIME_ZONE = process.env.APP_TIMEZONE ?? 'America/La_Paz';

// Dispara la generación diaria de ingresos recurrentes (US11). El @Cron vive en infraestructura;
// el caso de uso es puro (Constitución §I). Se omite en tests para no programar timers.
@Injectable()
export class RecurringIncomeScheduler {
  private readonly logger = new Logger(RecurringIncomeScheduler.name);

  constructor(
    @Inject(GENERATE_DUE_RECURRING_INCOMES)
    private readonly generate: GenerateDueRecurringIncomes,
  ) {}

  @Cron(CRON_EXPRESSION, { name: 'recurring-incomes', timeZone: TIME_ZONE })
  async handle(): Promise<void> {
    try {
      const result = await this.generate.run();
      this.logger.log(
        `Ingresos recurrentes: ${result.incomesCreated} creados, ` +
          `${result.templatesProcessed} plantillas, ${result.failures} fallos`,
      );
    } catch (err) {
      this.logger.error('Fallo en la generación de ingresos recurrentes', err as Error);
    }
  }
}
