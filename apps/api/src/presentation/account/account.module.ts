import { Module } from '@nestjs/common';
import { AccountUseCases } from '../../application/use-cases/account/account.use-cases';
import { ACCOUNT_REPOSITORY, type AccountRepository } from '../../domain/account/ports';
import { SETTINGS_REPOSITORY, type SettingsRepository } from '../../domain/settings/ports';
import { PrismaAccountRepository } from '../../infrastructure/prisma/account.repository';
import { PrismaSettingsRepository } from '../../infrastructure/prisma/settings.repository';
import { ACCOUNT_USE_CASES, AccountController } from './account.controller';

@Module({
  controllers: [AccountController],
  providers: [
    { provide: ACCOUNT_REPOSITORY, useClass: PrismaAccountRepository },
    { provide: SETTINGS_REPOSITORY, useClass: PrismaSettingsRepository },
    {
      provide: ACCOUNT_USE_CASES,
      useFactory: (repo: AccountRepository, settings: SettingsRepository) =>
        new AccountUseCases(repo, settings),
      inject: [ACCOUNT_REPOSITORY, SETTINGS_REPOSITORY],
    },
  ],
})
export class AccountModule {}
