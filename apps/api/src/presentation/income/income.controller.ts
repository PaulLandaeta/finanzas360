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
import { IncomeUseCases } from '../../application/use-cases/income/income.use-cases';
import type { Income } from '../../domain/income/income';
import type { CurrencyTotal, UpdateIncomeData } from '../../domain/income/ports';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateIncomeDto, ListIncomeQueryDto, UpdateIncomeDto } from './dto/income.dto';

export const INCOME_USE_CASES = 'INCOME_USE_CASES';

interface IncomeResponse {
  id: string;
  source: string;
  categoryId: string | null;
  amount: string;
  currency: string;
  date: string;
  description: string | null;
  paymentMethod: string;
  status: string;
  businessId: string | null;
  accountId: string | null;
  recurringIncomeId: string | null;
  createdAt: string;
  updatedAt: string;
}

function toResponse(income: Income): IncomeResponse {
  return {
    id: income.id,
    source: income.source,
    categoryId: income.categoryId,
    amount: income.amount,
    currency: income.currency,
    date: income.date.toISOString().slice(0, 10),
    description: income.description,
    paymentMethod: income.paymentMethod,
    status: income.status,
    businessId: income.businessId,
    accountId: income.accountId,
    recurringIncomeId: income.recurringIncomeId,
    createdAt: income.createdAt.toISOString(),
    updatedAt: income.updatedAt.toISOString(),
  };
}

export { toResponse as toIncomeResponse };

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

@Controller('incomes')
@UseGuards(JwtAuthGuard)
export class IncomeController {
  constructor(@Inject(INCOME_USE_CASES) private readonly useCases: IncomeUseCases) {}

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListIncomeQueryDto,
  ): Promise<{
    data: IncomeResponse[];
    page: number;
    pageSize: number;
    total: number;
    totalsByCurrency: CurrencyTotal[];
    totalAmountBob: string;
    usdRate: string;
  }> {
    const result = await this.useCases.list(user.id, {
      ...(query.source ? { source: query.source } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.month ? { month: query.month } : {}),
      ...(query.year ? { year: query.year } : {}),
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    });
    return { ...result, data: result.data.map(toResponse) };
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateIncomeDto,
  ): Promise<IncomeResponse> {
    const income = await this.useCases.create(user.id, {
      source: dto.source,
      categoryId: dto.categoryId ?? null,
      amount: dto.amount,
      currency: dto.currency ?? 'BOB',
      date: toDate(dto.date),
      description: dto.description ?? null,
      paymentMethod: dto.paymentMethod,
      status: dto.status,
      businessId: dto.businessId ?? null,
      accountId: dto.accountId ?? null,
    });
    return toResponse(income);
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<IncomeResponse> {
    return toResponse(await this.useCases.getById(user.id, id));
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateIncomeDto,
  ): Promise<IncomeResponse> {
    const data: UpdateIncomeData = {
      ...(dto.source !== undefined ? { source: dto.source } : {}),
      ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
      ...(dto.amount !== undefined ? { amount: dto.amount } : {}),
      ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
      ...(dto.date !== undefined ? { date: toDate(dto.date) } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.paymentMethod !== undefined ? { paymentMethod: dto.paymentMethod } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.businessId !== undefined ? { businessId: dto.businessId } : {}),
      ...(dto.accountId !== undefined ? { accountId: dto.accountId } : {}),
    };
    return toResponse(await this.useCases.update(user.id, id, data));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.useCases.remove(user.id, id);
  }

  @Post(':id/receive')
  @HttpCode(HttpStatus.OK)
  async receive(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<IncomeResponse> {
    return toResponse(await this.useCases.markReceived(user.id, id));
  }
}
