import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { BusinessUseCases } from '../../application/use-cases/business/business.use-cases';
import type { Business } from '../../domain/business/business';
import type { BusinessSummary } from '../../domain/business/ports';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateBusinessDto, PeriodQueryDto, UpdateBusinessDto } from './dto/business.dto';

export const BUSINESS_USE_CASES = 'BUSINESS_USE_CASES';

@Controller('businesses')
@UseGuards(JwtAuthGuard)
export class BusinessController {
  constructor(@Inject(BUSINESS_USE_CASES) private readonly useCases: BusinessUseCases) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser): Promise<Business[]> {
    return this.useCases.list(user.id);
  }

  @Get('comparison')
  comparison(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PeriodQueryDto,
  ): Promise<BusinessSummary[]> {
    return this.useCases.comparison(user.id, query.month, query.year);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBusinessDto,
  ): Promise<Business> {
    return this.useCases.create(user.id, {
      name: dto.name,
      type: dto.type,
      description: dto.description ?? null,
      status: dto.status,
    });
  }

  @Get(':id/summary')
  summary(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: PeriodQueryDto,
  ): Promise<BusinessSummary> {
    return this.useCases.summary(user.id, id, query.month, query.year);
  }

  @Put(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBusinessDto,
  ): Promise<Business> {
    return this.useCases.update(user.id, id, {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.type !== undefined ? { type: dto.type } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.useCases.remove(user.id, id);
  }
}
