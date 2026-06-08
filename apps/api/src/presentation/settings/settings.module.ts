import { Module } from '@nestjs/common';
import { SettingsUseCases } from '../../application/use-cases/settings/settings.use-cases';
import { SETTINGS_REPOSITORY, type SettingsRepository } from '../../domain/settings/ports';
import { PrismaSettingsRepository } from '../../infrastructure/prisma/settings.repository';
import { SETTINGS_USE_CASES, SettingsController } from './settings.controller';

@Module({
  controllers: [SettingsController],
  providers: [
    { provide: SETTINGS_REPOSITORY, useClass: PrismaSettingsRepository },
    {
      provide: SETTINGS_USE_CASES,
      useFactory: (repo: SettingsRepository) => new SettingsUseCases(repo),
      inject: [SETTINGS_REPOSITORY],
    },
  ],
})
export class SettingsModule {}
