import { Module } from '@nestjs/common';
import { GenerateDueRecurringIncomes } from '../../application/use-cases/recurring-income/generate-due-recurring-incomes.use-case';
import { RecurringIncomeUseCases } from '../../application/use-cases/recurring-income/recurring-income.use-cases';
import { AUDIT_LOGGER, type AuditLogger } from '../../domain/audit/ports';
import { INCOME_REPOSITORY, type IncomeRepository } from '../../domain/income/ports';
import {
  RECURRING_INCOME_REPOSITORY,
  type RecurringIncomeRepository,
} from '../../domain/recurring-income/ports';
import { CLOCK, type Clock } from '../../domain/shared/clock';
import { SystemClock } from '../../infrastructure/clock/system-clock';
import { PrismaIncomeRepository } from '../../infrastructure/prisma/income.repository';
import { PrismaRecurringIncomeRepository } from '../../infrastructure/prisma/recurring-income.repository';
import {
  GENERATE_DUE_RECURRING_INCOMES,
  RecurringIncomeScheduler,
} from '../../infrastructure/scheduler/recurring-income.scheduler';
import {
  RECURRING_INCOME_USE_CASES,
  RecurringIncomeController,
} from './recurring-income.controller';

@Module({
  controllers: [RecurringIncomeController],
  providers: [
    { provide: RECURRING_INCOME_REPOSITORY, useClass: PrismaRecurringIncomeRepository },
    { provide: INCOME_REPOSITORY, useClass: PrismaIncomeRepository },
    { provide: CLOCK, useClass: SystemClock },
    {
      provide: RECURRING_INCOME_USE_CASES,
      useFactory: (
        repo: RecurringIncomeRepository,
        incomes: IncomeRepository,
        audit: AuditLogger,
      ) => new RecurringIncomeUseCases(repo, incomes, audit),
      inject: [RECURRING_INCOME_REPOSITORY, INCOME_REPOSITORY, AUDIT_LOGGER],
    },
    {
      provide: GENERATE_DUE_RECURRING_INCOMES,
      useFactory: (
        repo: RecurringIncomeRepository,
        incomes: IncomeRepository,
        audit: AuditLogger,
        clock: Clock,
      ) => new GenerateDueRecurringIncomes(repo, incomes, audit, clock),
      inject: [RECURRING_INCOME_REPOSITORY, INCOME_REPOSITORY, AUDIT_LOGGER, CLOCK],
    },
    RecurringIncomeScheduler,
  ],
})
export class RecurringIncomeModule {}
