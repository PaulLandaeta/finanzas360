import { Module } from '@nestjs/common';
import { DebtUseCases } from '../../application/use-cases/debt/debt.use-cases';
import { GenerateDueDebtInstallments } from '../../application/use-cases/debt/generate-due-debt-installments.use-case';
import { AUDIT_LOGGER, type AuditLogger } from '../../domain/audit/ports';
import { DEBT_REPOSITORY, type DebtRepository } from '../../domain/debt/ports';
import { CLOCK, type Clock } from '../../domain/shared/clock';
import { SystemClock } from '../../infrastructure/clock/system-clock';
import { PrismaDebtRepository } from '../../infrastructure/prisma/debt.repository';
import {
  GENERATE_DUE_DEBT_INSTALLMENTS,
  DebtInstallmentScheduler,
} from '../../infrastructure/scheduler/debt-installment.scheduler';
import { DEBT_USE_CASES, DebtController } from './debt.controller';

@Module({
  controllers: [DebtController],
  providers: [
    { provide: DEBT_REPOSITORY, useClass: PrismaDebtRepository },
    { provide: CLOCK, useClass: SystemClock },
    {
      provide: DEBT_USE_CASES,
      useFactory: (repo: DebtRepository, audit: AuditLogger) => new DebtUseCases(repo, audit),
      inject: [DEBT_REPOSITORY, AUDIT_LOGGER],
    },
    {
      provide: GENERATE_DUE_DEBT_INSTALLMENTS,
      useFactory: (repo: DebtRepository, audit: AuditLogger, clock: Clock) =>
        new GenerateDueDebtInstallments(repo, audit, clock),
      inject: [DEBT_REPOSITORY, AUDIT_LOGGER, CLOCK],
    },
    DebtInstallmentScheduler,
  ],
})
export class DebtModule {}
