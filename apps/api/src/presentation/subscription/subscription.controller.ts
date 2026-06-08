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
  UseGuards,
} from '@nestjs/common';
import { SubscriptionUseCases } from '../../application/use-cases/subscription/subscription.use-cases';
import type { SubscriptionSummary } from '../../domain/subscription/ports';
import type { Subscription } from '../../domain/subscription/subscription';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateSubscriptionDto, UpdateSubscriptionDto } from './dto/subscription.dto';

export const SUBSCRIPTION_USE_CASES = 'SUBSCRIPTION_USE_CASES';

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

@Controller('subscriptions')
@UseGuards(JwtAuthGuard)
export class SubscriptionController {
  constructor(@Inject(SUBSCRIPTION_USE_CASES) private readonly useCases: SubscriptionUseCases) {}

  private present(s: Subscription): Record<string, unknown> {
    return {
      id: s.id,
      name: s.name,
      category: s.category,
      amount: s.amount,
      currency: s.currency,
      frequency: s.frequency,
      nextPaymentDate: s.nextPaymentDate.toISOString().slice(0, 10),
      paymentMethod: s.paymentMethod,
      status: s.status,
      monthlyCost: this.useCases.monthlyCostOf(s),
    };
  }

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>[]> {
    const subs = await this.useCases.list(user.id);
    return subs.map((s) => this.present(s));
  }

  @Get('summary')
  summary(@CurrentUser() user: AuthenticatedUser): Promise<SubscriptionSummary> {
    return this.useCases.summary(user.id);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSubscriptionDto,
  ): Promise<Record<string, unknown>> {
    const sub = await this.useCases.create(user.id, {
      name: dto.name,
      category: dto.category ?? null,
      amount: dto.amount,
      frequency: dto.frequency,
      nextPaymentDate: toDate(dto.nextPaymentDate),
      paymentMethod: dto.paymentMethod,
      status: dto.status ?? 'ACTIVE',
    });
    return this.present(sub);
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSubscriptionDto,
  ): Promise<Record<string, unknown>> {
    const sub = await this.useCases.update(user.id, id, {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
      ...(dto.amount !== undefined ? { amount: dto.amount } : {}),
      ...(dto.frequency !== undefined ? { frequency: dto.frequency } : {}),
      ...(dto.nextPaymentDate !== undefined ? { nextPaymentDate: toDate(dto.nextPaymentDate) } : {}),
      ...(dto.paymentMethod !== undefined ? { paymentMethod: dto.paymentMethod } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    });
    return this.present(sub);
  }

  @Post(':id/cancel')
  async cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>> {
    return this.present(await this.useCases.cancel(user.id, id));
  }

  @Post(':id/pause')
  async pause(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>> {
    return this.present(await this.useCases.pause(user.id, id));
  }

  @Post(':id/activate')
  async activate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>> {
    return this.present(await this.useCases.activate(user.id, id));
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
