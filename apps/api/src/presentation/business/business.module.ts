import { Module } from '@nestjs/common';
import { BusinessUseCases } from '../../application/use-cases/business/business.use-cases';
import { BUSINESS_REPOSITORY, type BusinessRepository } from '../../domain/business/ports';
import { PrismaBusinessRepository } from '../../infrastructure/prisma/business.repository';
import { BUSINESS_USE_CASES, BusinessController } from './business.controller';

@Module({
  controllers: [BusinessController],
  providers: [
    { provide: BUSINESS_REPOSITORY, useClass: PrismaBusinessRepository },
    {
      provide: BUSINESS_USE_CASES,
      useFactory: (repo: BusinessRepository) => new BusinessUseCases(repo),
      inject: [BUSINESS_REPOSITORY],
    },
  ],
})
export class BusinessModule {}
