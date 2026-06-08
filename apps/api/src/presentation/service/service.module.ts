import { Module } from '@nestjs/common';
import { GenerateDueServicePayments } from '../../application/use-cases/service/generate-due-service-payments.use-case';
import { ServiceUseCases } from '../../application/use-cases/service/service.use-cases';
import { AUDIT_LOGGER, type AuditLogger } from '../../domain/audit/ports';
import { SERVICE_REPOSITORY, type ServiceRepository } from '../../domain/service/ports';
import { CLOCK, type Clock } from '../../domain/shared/clock';
import { SystemClock } from '../../infrastructure/clock/system-clock';
import { PrismaServiceRepository } from '../../infrastructure/prisma/service.repository';
import {
  GENERATE_DUE_SERVICE_PAYMENTS,
  ServicePaymentScheduler,
} from '../../infrastructure/scheduler/service-payment.scheduler';
import { SERVICE_USE_CASES, ServiceController } from './service.controller';

@Module({
  controllers: [ServiceController],
  providers: [
    { provide: SERVICE_REPOSITORY, useClass: PrismaServiceRepository },
    { provide: CLOCK, useClass: SystemClock },
    {
      provide: SERVICE_USE_CASES,
      useFactory: (repo: ServiceRepository, audit: AuditLogger) => new ServiceUseCases(repo, audit),
      inject: [SERVICE_REPOSITORY, AUDIT_LOGGER],
    },
    {
      provide: GENERATE_DUE_SERVICE_PAYMENTS,
      useFactory: (repo: ServiceRepository, audit: AuditLogger, clock: Clock) =>
        new GenerateDueServicePayments(repo, audit, clock),
      inject: [SERVICE_REPOSITORY, AUDIT_LOGGER, CLOCK],
    },
    ServicePaymentScheduler,
  ],
})
export class ServiceModule {}
