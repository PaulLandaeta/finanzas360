import { Module } from '@nestjs/common';
import { StoreUseCases } from '../../application/use-cases/store/store.use-cases';
import { AUDIT_LOGGER, type AuditLogger } from '../../domain/audit/ports';
import { STORE_REPOSITORY, type StoreRepository } from '../../domain/store/ports';
import { PrismaStoreRepository } from '../../infrastructure/prisma/store.repository';
import { STORE_USE_CASES, StoreController } from './store.controller';

@Module({
  controllers: [StoreController],
  providers: [
    { provide: STORE_REPOSITORY, useClass: PrismaStoreRepository },
    {
      provide: STORE_USE_CASES,
      useFactory: (repo: StoreRepository, audit: AuditLogger) => new StoreUseCases(repo, audit),
      inject: [STORE_REPOSITORY, AUDIT_LOGGER],
    },
  ],
})
export class StoreModule {}
