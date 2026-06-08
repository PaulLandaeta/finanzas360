import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { LoanUseCases, type LoanSummary } from '../../application/use-cases/loan/loan.use-cases';
import type { Loan } from '../../domain/loan/loan';
import { expectedInterest } from '../../domain/loan/interest.service';
import { effectiveStatus, paidAmount, pendingBalance } from '../../domain/loan/loan-math';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateLoanDto, CreatePaymentDto, RefinanceLoanDto, UpdateLoanDto } from './dto/loan.dto';

export const LOAN_USE_CASES = 'LOAN_USE_CASES';

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function presentLoan(loan: Loan, now: Date): Record<string, unknown> {
  const pending = pendingBalance(loan.principal, loan.payments);
  return {
    id: loan.id,
    borrower: loan.borrower,
    principal: loan.principal,
    currency: loan.currency,
    interestType: loan.interestType,
    interestValue: loan.interestValue,
    date: loan.date.toISOString().slice(0, 10),
    dueDate: loan.dueDate.toISOString().slice(0, 10),
    status: effectiveStatus(loan.status, pending, loan.dueDate, now),
    notes: loan.notes,
    refinancedFromId: loan.refinancedFromId,
    paidAmount: paidAmount(loan.payments).toString(),
    pendingBalance: pending.toString(),
    expectedInterest: expectedInterest({
      principal: loan.principal,
      interestType: loan.interestType,
      interestValue: loan.interestValue,
      date: loan.date,
      dueDate: loan.dueDate,
    }),
    payments: loan.payments.map((p) => ({
      id: p.id,
      amount: p.amount,
      date: p.date.toISOString().slice(0, 10),
      paymentMethod: p.paymentMethod,
      note: p.note,
    })),
    createdAt: loan.createdAt.toISOString(),
  };
}

@Controller('loans')
@UseGuards(JwtAuthGuard)
export class LoanController {
  constructor(@Inject(LOAN_USE_CASES) private readonly useCases: LoanUseCases) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>[]> {
    const now = new Date();
    const loans = await this.useCases.list(user.id);
    return loans.map((l) => presentLoan(l, now));
  }

  @Get('summary')
  async summary(@CurrentUser() user: AuthenticatedUser): Promise<{
    totalReceivable: string;
    totalExpectedInterest: string;
    overdueLoans: Record<string, unknown>[];
  }> {
    const now = new Date();
    const summary: LoanSummary = await this.useCases.summary(user.id, now);
    return {
      totalReceivable: summary.totalReceivable,
      totalExpectedInterest: summary.totalExpectedInterest,
      overdueLoans: summary.overdueLoans.map((l) => presentLoan(l, now)),
    };
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateLoanDto,
  ): Promise<Record<string, unknown>> {
    const loan = await this.useCases.create(user.id, {
      borrower: dto.borrower,
      principal: dto.principal,
      interestType: dto.interestType,
      interestValue: dto.interestValue,
      date: toDate(dto.date),
      dueDate: toDate(dto.dueDate),
      notes: dto.notes ?? null,
    });
    return presentLoan(loan, new Date());
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>> {
    return presentLoan(await this.useCases.getById(user.id, id), new Date());
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLoanDto,
  ): Promise<Record<string, unknown>> {
    const loan = await this.useCases.update(user.id, id, {
      ...(dto.borrower !== undefined ? { borrower: dto.borrower } : {}),
      ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      ...(dto.dueDate !== undefined ? { dueDate: toDate(dto.dueDate) } : {}),
    });
    return presentLoan(loan, new Date());
  }

  @Post(':id/payments')
  async addPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreatePaymentDto,
  ): Promise<Record<string, unknown>> {
    const loan = await this.useCases.addPayment(user.id, id, {
      amount: dto.amount,
      date: toDate(dto.date),
      paymentMethod: dto.paymentMethod,
      note: dto.note ?? null,
    });
    return presentLoan(loan, new Date());
  }

  @Post(':id/refinance')
  async refinance(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RefinanceLoanDto,
  ): Promise<Record<string, unknown>> {
    const loan = await this.useCases.refinance(
      user.id,
      id,
      {
        dueDate: toDate(dto.dueDate),
        interestType: dto.interestType,
        interestValue: dto.interestValue,
        notes: dto.notes ?? null,
      },
      new Date(),
    );
    return presentLoan(loan, new Date());
  }
}
