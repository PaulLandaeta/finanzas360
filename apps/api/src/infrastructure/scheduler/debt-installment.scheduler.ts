import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { GenerateDueDebtInstallments } from '../../application/use-cases/debt/generate-due-debt-installments.use-case';

export const GENERATE_DUE_DEBT_INSTALLMENTS = 'GENERATE_DUE_DEBT_INSTALLMENTS';

const CRON_EXPRESSION = process.env.RECURRING_DEBT_CRON ?? '15 0 * * *';
const TIME_ZONE = process.env.APP_TIMEZONE ?? 'America/La_Paz';

// Dispara la generación diaria de cuotas de deudas (US13). El @Cron vive en infraestructura;
// el caso de uso es puro (Constitución §I).
@Injectable()
export class DebtInstallmentScheduler {
  private readonly logger = new Logger(DebtInstallmentScheduler.name);

  constructor(
    @Inject(GENERATE_DUE_DEBT_INSTALLMENTS)
    private readonly generate: GenerateDueDebtInstallments,
  ) {}

  @Cron(CRON_EXPRESSION, { name: 'debt-installments', timeZone: TIME_ZONE })
  async handle(): Promise<void> {
    try {
      const result = await this.generate.run();
      this.logger.log(
        `Cuotas de deudas: ${result.installmentsCreated} creadas, ` +
          `${result.debtsProcessed} deudas, ${result.failures} fallos`,
      );
    } catch (err) {
      this.logger.error('Fallo en la generación de cuotas de deudas', err as Error);
    }
  }
}
