import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  CreatePaymentData,
  CreateServiceData,
  ServiceRepository,
  UpdateServiceData,
} from '../../domain/service/ports';
import type {
  HouseholdService,
  ServicePayment,
  UpcomingServicePayment,
} from '../../domain/service/service';
import { PrismaService } from './prisma.service';

type ServiceRow = Prisma.HouseholdServiceGetPayload<Record<string, never>>;
type PaymentRow = Prisma.ServicePaymentGetPayload<Record<string, never>>;

@Injectable()
export class PrismaServiceRepository implements ServiceRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toService(row: ServiceRow): HouseholdService {
    return {
      id: row.id,
      userId: row.userId,
      name: row.name,
      recurring: row.recurring,
      frequency: row.frequency,
      defaultAmount: row.defaultAmount ? row.defaultAmount.toFixed(2) : null,
      variableAmount: row.variableAmount,
      startDate: row.startDate,
      nextDueDate: row.nextDueDate,
      createdAt: row.createdAt,
    };
  }

  private toPayment(row: PaymentRow): ServicePayment {
    return {
      id: row.id,
      serviceId: row.serviceId,
      amount: row.amount.toFixed(2),
      currency: row.currency,
      dueDate: row.dueDate,
      paidDate: row.paidDate,
      status: row.status,
      createdAt: row.createdAt,
    };
  }

  async listServices(userId: string): Promise<HouseholdService[]> {
    const rows = await this.prisma.householdService.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    });
    return rows.map((r) => this.toService(r));
  }

  async findService(id: string, userId: string): Promise<HouseholdService | null> {
    const row = await this.prisma.householdService.findFirst({ where: { id, userId } });
    return row ? this.toService(row) : null;
  }

  async createService(data: CreateServiceData): Promise<HouseholdService> {
    const row = await this.prisma.householdService.create({
      data: {
        userId: data.userId,
        name: data.name,
        recurring: data.recurring,
        frequency: data.frequency,
        defaultAmount: data.defaultAmount ? new Prisma.Decimal(data.defaultAmount) : null,
        variableAmount: data.variableAmount,
        startDate: data.startDate,
        nextDueDate: data.nextDueDate,
      },
    });
    return this.toService(row);
  }

  async updateService(
    id: string,
    userId: string,
    data: UpdateServiceData,
  ): Promise<HouseholdService> {
    await this.prisma.householdService.updateMany({
      where: { id, userId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.recurring !== undefined ? { recurring: data.recurring } : {}),
        ...(data.frequency !== undefined ? { frequency: data.frequency } : {}),
        ...(data.defaultAmount !== undefined
          ? { defaultAmount: data.defaultAmount ? new Prisma.Decimal(data.defaultAmount) : null }
          : {}),
        ...(data.variableAmount !== undefined ? { variableAmount: data.variableAmount } : {}),
        ...(data.startDate !== undefined ? { startDate: data.startDate } : {}),
        ...(data.nextDueDate !== undefined ? { nextDueDate: data.nextDueDate } : {}),
      },
    });
    const row = await this.prisma.householdService.findFirstOrThrow({ where: { id, userId } });
    return this.toService(row);
  }

  async deleteService(id: string, userId: string): Promise<void> {
    await this.prisma.householdService.deleteMany({ where: { id, userId } });
  }

  async listPayments(serviceId: string, userId: string): Promise<ServicePayment[]> {
    const rows = await this.prisma.servicePayment.findMany({
      where: { serviceId, service: { userId } },
      orderBy: { dueDate: 'desc' },
    });
    return rows.map((r) => this.toPayment(r));
  }

  async findPayment(paymentId: string, userId: string): Promise<ServicePayment | null> {
    const row = await this.prisma.servicePayment.findFirst({
      where: { id: paymentId, service: { userId } },
    });
    return row ? this.toPayment(row) : null;
  }

  async createPayment(data: CreatePaymentData): Promise<ServicePayment> {
    const row = await this.prisma.servicePayment.create({
      data: {
        serviceId: data.serviceId,
        amount: new Prisma.Decimal(data.amount),
        dueDate: data.dueDate,
      },
    });
    return this.toPayment(row);
  }

  async updatePaymentAmount(
    paymentId: string,
    userId: string,
    amount: string,
  ): Promise<ServicePayment> {
    await this.prisma.servicePayment.updateMany({
      where: { id: paymentId, service: { userId } },
      data: { amount: new Prisma.Decimal(amount) },
    });
    const row = await this.prisma.servicePayment.findFirstOrThrow({
      where: { id: paymentId, service: { userId } },
    });
    return this.toPayment(row);
  }

  async markPaid(paymentId: string, userId: string, paidDate: Date): Promise<ServicePayment> {
    await this.prisma.servicePayment.updateMany({
      where: { id: paymentId, service: { userId } },
      data: { status: 'PAID', paidDate },
    });
    const row = await this.prisma.servicePayment.findFirstOrThrow({
      where: { id: paymentId, service: { userId } },
    });
    return this.toPayment(row);
  }

  async upcoming(userId: string): Promise<UpcomingServicePayment[]> {
    const rows = await this.prisma.servicePayment.findMany({
      where: { status: 'PENDING', service: { userId } },
      orderBy: { dueDate: 'asc' },
      include: { service: true },
    });
    return rows.map((r) => ({
      ...this.toPayment(r),
      serviceName: r.service.name,
    }));
  }

  async listDueRecurring(today: Date): Promise<HouseholdService[]> {
    const rows = await this.prisma.householdService.findMany({
      where: { recurring: true, nextDueDate: { lte: today } },
      orderBy: { nextDueDate: 'asc' },
    });
    return rows.map((r) => this.toService(r));
  }

  async existsPayment(serviceId: string, dueDate: Date): Promise<boolean> {
    const count = await this.prisma.servicePayment.count({ where: { serviceId, dueDate } });
    return count > 0;
  }
}
