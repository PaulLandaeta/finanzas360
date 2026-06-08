import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { GetDashboard, type DashboardResult } from '../../application/use-cases/dashboard/get-dashboard';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

export const GET_DASHBOARD = 'GET_DASHBOARD';

class DashboardQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month!: number;

  @Type(() => Number)
  @IsInt()
  year!: number;
}

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(@Inject(GET_DASHBOARD) private readonly getDashboard: GetDashboard) {}

  @Get()
  execute(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DashboardQueryDto,
  ): Promise<DashboardResult> {
    return this.getDashboard.execute(user.id, query.month, query.year);
  }
}
