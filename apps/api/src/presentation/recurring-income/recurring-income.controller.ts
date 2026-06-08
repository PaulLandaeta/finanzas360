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
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { SubscriptionStatus } from '@finanzas360/shared';
import {
  RecurringIncomeUseCases,
  type UpdateRecurringIncomeInput,
} from '../../application/use-cases/recurring-income/recurring-income.use-cases';
import type { RecurringIncome } from '../../domain/recurring-income/recurring-income';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { toIncomeResponse } from '../income/income.controller';
import { CreateRecurringIncomeDto, UpdateRecurringIncomeDto } from './dto/recurring-income.dto';

export const RECURRING_INCOME_USE_CASES = 'RECURRING_INCOME_USE_CASES';

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateOnly(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

@Controller('recurring-incomes')
@UseGuards(JwtAuthGuard)
export class RecurringIncomeController {
  constructor(
    @Inject(RECURRING_INCOME_USE_CASES) private readonly useCases: RecurringIncomeUseCases,
  ) {}

  private present(r: RecurringIncome): Record<string, unknown> {
    return {
      id: r.id,
      source: r.source,
      categoryId: r.categoryId,
      amount: r.amount,
      currency: r.currency,
      description: r.description,
      paymentMethod: r.paymentMethod,
      businessId: r.businessId,
      accountId: r.accountId,
      frequency: r.frequency,
      startDate: dateOnly(r.startDate),
      endDate: dateOnly(r.endDate),
      nextRunDate: dateOnly(r.nextRunDate),
      lastGeneratedDate: dateOnly(r.lastGeneratedDate),
      status: r.status,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('status') status?: SubscriptionStatus,
  ): Promise<Record<string, unknown>[]> {
    const items = await this.useCases.list(user.id, status);
    return items.map((r) => this.present(r));
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>> {
    return this.present(await this.useCases.getById(user.id, id));
  }

  @Get(':id/generated')
  async generated(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ReturnType<typeof toIncomeResponse>[]> {
    const incomes = await this.useCases.listGenerated(user.id, id);
    return incomes.map((i) => toIncomeResponse(i));
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateRecurringIncomeDto,
  ): Promise<Record<string, unknown>> {
    const created = await this.useCases.create(user.id, {
      source: dto.source,
      categoryId: dto.categoryId ?? null,
      amount: dto.amount,
      description: dto.description ?? null,
      paymentMethod: dto.paymentMethod,
      businessId: dto.businessId ?? null,
      accountId: dto.accountId ?? null,
      frequency: dto.frequency,
      startDate: toDate(dto.startDate),
      endDate: dto.endDate ? toDate(dto.endDate) : null,
    });
    return this.present(created);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRecurringIncomeDto,
  ): Promise<Record<string, unknown>> {
    const patch: UpdateRecurringIncomeInput = {
      ...(dto.source !== undefined ? { source: dto.source } : {}),
      ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
      ...(dto.amount !== undefined ? { amount: dto.amount } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.paymentMethod !== undefined ? { paymentMethod: dto.paymentMethod } : {}),
      ...(dto.businessId !== undefined ? { businessId: dto.businessId } : {}),
      ...(dto.accountId !== undefined ? { accountId: dto.accountId } : {}),
      ...(dto.frequency !== undefined ? { frequency: dto.frequency } : {}),
      ...(dto.startDate !== undefined ? { startDate: toDate(dto.startDate) } : {}),
      ...(dto.endDate !== undefined
        ? { endDate: dto.endDate === null ? null : toDate(dto.endDate) }
        : {}),
    };
    return this.present(await this.useCases.update(user.id, id, patch));
  }

  @Post(':id/pause')
  async pause(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>> {
    return this.present(await this.useCases.pause(user.id, id));
  }

  @Post(':id/resume')
  async resume(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>> {
    return this.present(await this.useCases.resume(user.id, id));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.useCases.cancel(user.id, id).then(() => undefined);
  }
}
