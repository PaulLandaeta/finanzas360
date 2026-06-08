import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { GenerateDueServicePayments } from '../../application/use-cases/service/generate-due-service-payments.use-case';

export const GENERATE_DUE_SERVICE_PAYMENTS = 'GENERATE_DUE_SERVICE_PAYMENTS';

const CRON_EXPRESSION = process.env.RECURRING_SERVICE_CRON ?? '10 0 * * *';
const TIME_ZONE = process.env.APP_TIMEZONE ?? 'America/La_Paz';

// Dispara la generación diaria de pagos de servicios recurrentes (US12). El @Cron vive en
// infraestructura; el caso de uso es puro (Constitución §I).
@Injectable()
export class ServicePaymentScheduler {
  private readonly logger = new Logger(ServicePaymentScheduler.name);

  constructor(
    @Inject(GENERATE_DUE_SERVICE_PAYMENTS)
    private readonly generate: GenerateDueServicePayments,
  ) {}

  @Cron(CRON_EXPRESSION, { name: 'service-payments', timeZone: TIME_ZONE })
  async handle(): Promise<void> {
    try {
      const result = await this.generate.run();
      this.logger.log(
        `Pagos de servicios: ${result.paymentsCreated} creados, ` +
          `${result.servicesProcessed} servicios, ${result.failures} fallos`,
      );
    } catch (err) {
      this.logger.error('Fallo en la generación de pagos de servicios', err as Error);
    }
  }
}
