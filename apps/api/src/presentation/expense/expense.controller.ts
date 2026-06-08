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
import {
  DaughterExpensesSummaryUseCase,
  type DaughterExpensesSummary,
} from '../../application/use-cases/expense/daughter-summary';
import { ExpenseUseCases } from '../../application/use-cases/expense/expense.use-cases';
import type { Expense } from '../../domain/expense/expense';
import type { CategoryTotal, UpdateExpenseData } from '../../domain/expense/ports';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CreateExpenseDto,
  DaughterSummaryQueryDto,
  ListExpenseQueryDto,
  UpdateExpenseDto,
} from './dto/expense.dto';

export const EXPENSE_USE_CASES = 'EXPENSE_USE_CASES';
export const DAUGHTER_SUMMARY_USE_CASE = 'DAUGHTER_SUMMARY_USE_CASE';

interface ExpenseResponse {
  id: string;
  categoryId: string;
  amount: string;
  currency: string;
  date: string;
  description: string | null;
  paymentMethod: string;
  type: string;
  businessId: string | null;
  storeId: string | null;
  accountId: string | null;
  forDaughter: boolean;
  createdAt: string;
  updatedAt: string;
}

function toResponse(e: Expense): ExpenseResponse {
  return {
    id: e.id,
    categoryId: e.categoryId,
    amount: e.amount,
    currency: e.currency,
    date: e.date.toISOString().slice(0, 10),
    description: e.description,
    paymentMethod: e.paymentMethod,
    type: e.type,
    businessId: e.businessId,
    storeId: e.storeId,
    accountId: e.accountId,
    forDaughter: e.forDaughter,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  };
}

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

@Controller('expenses')
@UseGuards(JwtAuthGuard)
export class ExpenseController {
  constructor(
    @Inject(EXPENSE_USE_CASES) private readonly useCases: ExpenseUseCases,
    @Inject(DAUGHTER_SUMMARY_USE_CASE)
    private readonly daughterSummary: DaughterExpensesSummaryUseCase,
  ) {}

  @Get('summary/daughter')
  daughter(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DaughterSummaryQueryDto,
  ): Promise<DaughterExpensesSummary> {
    return this.daughterSummary.execute(user.id, query.month, query.year, query.months ?? 6);
  }

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListExpenseQueryDto,
  ): Promise<{
    data: ExpenseResponse[];
    page: number;
    pageSize: number;
    total: number;
    totalAmount: string;
    totalsByCategory: CategoryTotal[];
  }> {
    const result = await this.useCases.list(user.id, {
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.businessId ? { businessId: query.businessId } : {}),
      ...(query.forDaughter !== undefined ? { forDaughter: query.forDaughter } : {}),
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
    @Body() dto: CreateExpenseDto,
  ): Promise<ExpenseResponse> {
    const expense = await this.useCases.create(user.id, {
      categoryId: dto.categoryId,
      amount: dto.amount,
      date: toDate(dto.date),
      description: dto.description ?? null,
      paymentMethod: dto.paymentMethod,
      type: dto.type,
      businessId: dto.businessId ?? null,
      storeId: dto.storeId ?? null,
      accountId: dto.accountId ?? null,
      forDaughter: dto.forDaughter ?? false,
    });
    return toResponse(expense);
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ExpenseResponse> {
    return toResponse(await this.useCases.getById(user.id, id));
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateExpenseDto,
  ): Promise<ExpenseResponse> {
    const data: UpdateExpenseData = {
      ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
      ...(dto.amount !== undefined ? { amount: dto.amount } : {}),
      ...(dto.date !== undefined ? { date: toDate(dto.date) } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.paymentMethod !== undefined ? { paymentMethod: dto.paymentMethod } : {}),
      ...(dto.type !== undefined ? { type: dto.type } : {}),
      ...(dto.businessId !== undefined ? { businessId: dto.businessId } : {}),
      ...(dto.storeId !== undefined ? { storeId: dto.storeId } : {}),
      ...(dto.accountId !== undefined ? { accountId: dto.accountId } : {}),
      ...(dto.forDaughter !== undefined ? { forDaughter: dto.forDaughter } : {}),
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
}
