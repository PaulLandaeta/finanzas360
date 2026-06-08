import { Module } from '@nestjs/common';
import { SubscriptionUseCases } from '../../application/use-cases/subscription/subscription.use-cases';
import { AUDIT_LOGGER, type AuditLogger } from '../../domain/audit/ports';
import { SUBSCRIPTION_REPOSITORY, type SubscriptionRepository } from '../../domain/subscription/ports';
import { PrismaSubscriptionRepository } from '../../infrastructure/prisma/subscription.repository';
import { SUBSCRIPTION_USE_CASES, SubscriptionController } from './subscription.controller';

@Module({
  controllers: [SubscriptionController],
  providers: [
    { provide: SUBSCRIPTION_REPOSITORY, useClass: PrismaSubscriptionRepository },
    {
      provide: SUBSCRIPTION_USE_CASES,
      useFactory: (repo: SubscriptionRepository, audit: AuditLogger) =>
        new SubscriptionUseCases(repo, audit),
      inject: [SUBSCRIPTION_REPOSITORY, AUDIT_LOGGER],
    },
  ],
})
export class SubscriptionModule {}
