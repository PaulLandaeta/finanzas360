import { Module } from '@nestjs/common';
import { IncomeUseCases } from '../../application/use-cases/income/income.use-cases';
import { AUDIT_LOGGER, type AuditLogger } from '../../domain/audit/ports';
import { INCOME_REPOSITORY, type IncomeRepository } from '../../domain/income/ports';
import { SETTINGS_REPOSITORY, type SettingsRepository } from '../../domain/settings/ports';
import { PrismaIncomeRepository } from '../../infrastructure/prisma/income.repository';
import { PrismaSettingsRepository } from '../../infrastructure/prisma/settings.repository';
import { INCOME_USE_CASES, IncomeController } from './income.controller';

@Module({
  controllers: [IncomeController],
  providers: [
    { provide: INCOME_REPOSITORY, useClass: PrismaIncomeRepository },
    { provide: SETTINGS_REPOSITORY, useClass: PrismaSettingsRepository },
    {
      provide: INCOME_USE_CASES,
      useFactory: (repo: IncomeRepository, audit: AuditLogger, settings: SettingsRepository) =>
        new IncomeUseCases(repo, audit, settings),
      inject: [INCOME_REPOSITORY, AUDIT_LOGGER, SETTINGS_REPOSITORY],
    },
  ],
})
export class IncomeModule {}
