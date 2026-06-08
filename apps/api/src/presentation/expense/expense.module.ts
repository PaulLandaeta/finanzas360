import { Module } from '@nestjs/common';
import { DaughterExpensesSummaryUseCase } from '../../application/use-cases/expense/daughter-summary';
import { ExpenseUseCases } from '../../application/use-cases/expense/expense.use-cases';
import { AUDIT_LOGGER, type AuditLogger } from '../../domain/audit/ports';
import { EXPENSE_REPOSITORY, type ExpenseRepository } from '../../domain/expense/ports';
import { PrismaExpenseRepository } from '../../infrastructure/prisma/expense.repository';
import { DAUGHTER_SUMMARY_USE_CASE, EXPENSE_USE_CASES, ExpenseController } from './expense.controller';

@Module({
  controllers: [ExpenseController],
  providers: [
    { provide: EXPENSE_REPOSITORY, useClass: PrismaExpenseRepository },
    {
      provide: EXPENSE_USE_CASES,
      useFactory: (repo: ExpenseRepository, audit: AuditLogger) => new ExpenseUseCases(repo, audit),
      inject: [EXPENSE_REPOSITORY, AUDIT_LOGGER],
    },
    {
      provide: DAUGHTER_SUMMARY_USE_CASE,
      useFactory: (repo: ExpenseRepository) => new DaughterExpensesSummaryUseCase(repo),
      inject: [EXPENSE_REPOSITORY],
    },
  ],
})
export class ExpenseModule {}
