import { Module } from '@nestjs/common';
import { LoanUseCases } from '../../application/use-cases/loan/loan.use-cases';
import { AUDIT_LOGGER, type AuditLogger } from '../../domain/audit/ports';
import { LOAN_REPOSITORY, type LoanRepository } from '../../domain/loan/ports';
import { PrismaLoanRepository } from '../../infrastructure/prisma/loan.repository';
import { LOAN_USE_CASES, LoanController } from './loan.controller';

@Module({
  controllers: [LoanController],
  providers: [
    { provide: LOAN_REPOSITORY, useClass: PrismaLoanRepository },
    {
      provide: LOAN_USE_CASES,
      useFactory: (repo: LoanRepository, audit: AuditLogger) => new LoanUseCases(repo, audit),
      inject: [LOAN_REPOSITORY, AUDIT_LOGGER],
    },
  ],
})
export class LoanModule {}
