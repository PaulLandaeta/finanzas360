import { Module } from '@nestjs/common';
import { GetDashboard } from '../../application/use-cases/dashboard/get-dashboard';
import { DASHBOARD_REPOSITORY, type DashboardRepository } from '../../domain/dashboard/ports';
import { PrismaDashboardRepository } from '../../infrastructure/prisma/dashboard.repository';
import { DashboardController, GET_DASHBOARD } from './dashboard.controller';

@Module({
  controllers: [DashboardController],
  providers: [
    { provide: DASHBOARD_REPOSITORY, useClass: PrismaDashboardRepository },
    {
      provide: GET_DASHBOARD,
      useFactory: (repo: DashboardRepository) => new GetDashboard(repo),
      inject: [DASHBOARD_REPOSITORY],
    },
  ],
})
export class DashboardModule {}
