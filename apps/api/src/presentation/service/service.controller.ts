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
  UseGuards,
} from '@nestjs/common';
import {
  ServiceUseCases,
  type UpdateServiceInput,
} from '../../application/use-cases/service/service.use-cases';
import type {
  HouseholdService,
  ServicePayment,
  UpcomingServicePayment,
} from '../../domain/service/service';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CreatePaymentDto,
  CreateServiceDto,
  EditPaymentDto,
  MarkPaidDto,
  UpdateServiceDto,
} from './dto/service.dto';

export const SERVICE_USE_CASES = 'SERVICE_USE_CASES';

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateOnly(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

function presentService(s: HouseholdService): Record<string, unknown> {
  return {
    id: s.id,
    name: s.name,
    recurring: s.recurring,
    frequency: s.frequency,
    defaultAmount: s.defaultAmount,
    variableAmount: s.variableAmount,
    startDate: dateOnly(s.startDate),
    nextDueDate: dateOnly(s.nextDueDate),
  };
}

function presentPayment(p: ServicePayment): Record<string, unknown> {
  return {
    id: p.id,
    serviceId: p.serviceId,
    amount: p.amount,
    currency: p.currency,
    dueDate: p.dueDate.toISOString().slice(0, 10),
    paidDate: p.paidDate ? p.paidDate.toISOString().slice(0, 10) : null,
    status: p.status,
  };
}

@Controller('services')
@UseGuards(JwtAuthGuard)
export class ServiceController {
  constructor(@Inject(SERVICE_USE_CASES) private readonly useCases: ServiceUseCases) {}

  @Get()
  async listServices(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>[]> {
    const services = await this.useCases.listServices(user.id);
    return services.map(presentService);
  }

  @Post()
  async createService(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateServiceDto,
  ): Promise<Record<string, unknown>> {
    const service = await this.useCases.createService(user.id, {
      name: dto.name,
      recurring: dto.recurring ?? false,
      ...(dto.frequency !== undefined ? { frequency: dto.frequency } : {}),
      ...(dto.defaultAmount !== undefined ? { defaultAmount: dto.defaultAmount } : {}),
      ...(dto.variableAmount !== undefined ? { variableAmount: dto.variableAmount } : {}),
      ...(dto.startDate !== undefined ? { startDate: toDate(dto.startDate) } : {}),
    });
    return presentService(service);
  }

  @Patch(':id')
  async updateService(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServiceDto,
  ): Promise<Record<string, unknown>> {
    const patch: UpdateServiceInput = {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.recurring !== undefined ? { recurring: dto.recurring } : {}),
      ...(dto.frequency !== undefined ? { frequency: dto.frequency } : {}),
      ...(dto.defaultAmount !== undefined ? { defaultAmount: dto.defaultAmount } : {}),
      ...(dto.variableAmount !== undefined ? { variableAmount: dto.variableAmount } : {}),
      ...(dto.startDate !== undefined ? { startDate: toDate(dto.startDate) } : {}),
    };
    return presentService(await this.useCases.updateService(user.id, id, patch));
  }

  @Get('payments/upcoming')
  async upcoming(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>[]> {
    const payments = await this.useCases.upcoming(user.id);
    return payments.map((p: UpcomingServicePayment) => ({
      ...presentPayment(p),
      serviceName: p.serviceName,
    }));
  }

  @Post('payments/:id/pay')
  async markPaid(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MarkPaidDto,
  ): Promise<Record<string, unknown>> {
    const paidDate = dto.paidDate ? toDate(dto.paidDate) : new Date();
    return presentPayment(await this.useCases.markPaid(user.id, id, paidDate));
  }

  @Patch('payments/:id')
  async editPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EditPaymentDto,
  ): Promise<Record<string, unknown>> {
    return presentPayment(await this.useCases.editPaymentAmount(user.id, id, dto.amount));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeService(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.useCases.removeService(user.id, id);
  }

  @Get(':id/payments')
  async listPayments(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Record<string, unknown>[]> {
    const payments = await this.useCases.listPayments(user.id, id);
    return payments.map(presentPayment);
  }

  @Post(':id/payments')
  async registerPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreatePaymentDto,
  ): Promise<Record<string, unknown>> {
    const payment = await this.useCases.registerPayment(user.id, id, {
      amount: dto.amount,
      dueDate: toDate(dto.dueDate),
    });
    return presentPayment(payment);
  }
}
