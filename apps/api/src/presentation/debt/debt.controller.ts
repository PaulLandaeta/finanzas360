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
import type { DebtStatus } from '@finanzas360/shared';
import {
  DebtUseCases,
  type DebtSummary,
  type DebtView,
  type UpdateDebtInput,
} from '../../application/use-cases/debt/debt.use-cases';
import type { DebtPayment } from '../../domain/debt/debt';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateDebtDto, PayInstallmentDto, UpdateDebtDto } from './dto/debt.dto';

export const DEBT_USE_CASES = 'DEBT_USE_CASES';

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function presentDebt(d: DebtView): Record<string, unknown> {
  return {
    id: d.id,
    creditor: d.creditor,
    description: d.description,
    principal: d.principal,
    currency: d.currency,
    interestRate: d.interestRate,
    installmentAmount: d.installmentAmount,
    installments: d.installments,
    frequency: d.frequency,
    startDate: d.startDate.toISOString().slice(0, 10),
    nextDueDate: d.nextDueDate.toISOString().slice(0, 10),
    status: d.status,
    outstanding: d.outstanding,
    paidInstallments: d.paidInstallments,
  };
}

function presentPayment(p: DebtPayment): Record<string, unknown> {
  return {
    id: p.id,
    debtId: p.debtId,
    amount: p.amount,
    currency: p.currency,
    dueDate: p.dueDate.toISOString().slice(0, 10),
    paidDate: p.paidDate ? p.paidDate.toISOString().slice(0, 10) : null,
    status: p.status,
    note: p.note,
  };
}

@Controller('debts')
@UseGuards(JwtAuthGuard)
export class DebtController {
  constructor(@Inject(DEBT_USE_CASES) private readonly useCases: DebtUseCases) {}

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('status') status?: DebtStatus,
  ): Promise<Record<string, unknown>[]> {
    const debts = await this.useCases.list(user.id, status);
    return debts.map(presentDebt);
  }

  @Get('summary')
  summary(@CurrentUser() user: AuthenticatedUser): Promise<DebtSummary> {
    return this.useCases.summary(user.id);
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>> {
    return presentDebt(await this.useCases.getById(user.id, id));
  }

  @Get(':id/payments')
  async listPayments(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>[]> {
    const payments = await this.useCases.listPayments(user.id, id);
    return payments.map(presentPayment);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateDebtDto,
  ): Promise<Record<string, unknown>> {
    const created = await this.useCases.create(user.id, {
      creditor: dto.creditor,
      description: dto.description ?? null,
      principal: dto.principal,
      interestRate: dto.interestRate ?? null,
      installmentAmount: dto.installmentAmount,
      installments: dto.installments,
      frequency: dto.frequency ?? 'MONTHLY',
      startDate: toDate(dto.startDate),
    });
    return presentDebt(created);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDebtDto,
  ): Promise<Record<string, unknown>> {
    const patch: UpdateDebtInput = {
      ...(dto.creditor !== undefined ? { creditor: dto.creditor } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.principal !== undefined ? { principal: dto.principal } : {}),
      ...(dto.interestRate !== undefined ? { interestRate: dto.interestRate } : {}),
      ...(dto.installmentAmount !== undefined ? { installmentAmount: dto.installmentAmount } : {}),
      ...(dto.installments !== undefined ? { installments: dto.installments } : {}),
      ...(dto.frequency !== undefined ? { frequency: dto.frequency } : {}),
      ...(dto.startDate !== undefined ? { startDate: toDate(dto.startDate) } : {}),
    };
    return presentDebt(await this.useCases.update(user.id, id, patch));
  }

  @Post(':id/pause')
  async pause(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>> {
    return presentDebt(await this.useCases.pause(user.id, id));
  }

  @Post(':id/resume')
  async resume(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>> {
    return presentDebt(await this.useCases.resume(user.id, id));
  }

  @Post('payments/:paymentId/pay')
  async payInstallment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @Body() dto: PayInstallmentDto,
  ): Promise<Record<string, unknown>> {
    const paidDate = dto.paidDate ? toDate(dto.paidDate) : new Date();
    return presentPayment(await this.useCases.payInstallment(user.id, paymentId, paidDate));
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
