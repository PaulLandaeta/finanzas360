import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Subscription } from '../../domain/subscription/subscription';
import type {
  CreateSubscriptionData,
  SubscriptionRepository,
  UpdateSubscriptionData,
} from '../../domain/subscription/ports';
import { PrismaService } from './prisma.service';

type Row = {
  id: string;
  userId: string;
  name: string;
  category: string | null;
  amount: Prisma.Decimal;
  currency: string;
  frequency: Subscription['frequency'];
  nextPaymentDate: Date;
  paymentMethod: Subscription['paymentMethod'];
  status: Subscription['status'];
  createdAt: Date;
};

@Injectable()
export class PrismaSubscriptionRepository implements SubscriptionRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toDomain(row: Row): Subscription {
    return {
      id: row.id,
      userId: row.userId,
      name: row.name,
      category: row.category,
      amount: row.amount.toFixed(2),
      currency: row.currency,
      frequency: row.frequency,
      nextPaymentDate: row.nextPaymentDate,
      paymentMethod: row.paymentMethod,
      status: row.status,
      createdAt: row.createdAt,
    };
  }

  async list(userId: string): Promise<Subscription[]> {
    const rows = await this.prisma.subscription.findMany({
      where: { userId },
      orderBy: { nextPaymentDate: 'asc' },
    });
    return rows.map((r) => this.toDomain(r as Row));
  }

  async findById(id: string, userId: string): Promise<Subscription | null> {
    const row = await this.prisma.subscription.findFirst({ where: { id, userId } });
    return row ? this.toDomain(row as Row) : null;
  }

  async create(data: CreateSubscriptionData): Promise<Subscription> {
    const row = await this.prisma.subscription.create({
      data: {
        userId: data.userId,
        name: data.name,
        category: data.category,
        amount: new Prisma.Decimal(data.amount),
        frequency: data.frequency,
        nextPaymentDate: data.nextPaymentDate,
        paymentMethod: data.paymentMethod,
        status: data.status,
      },
    });
    return this.toDomain(row as Row);
  }

  async update(id: string, userId: string, data: UpdateSubscriptionData): Promise<Subscription> {
    await this.prisma.subscription.updateMany({
      where: { id, userId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.amount !== undefined ? { amount: new Prisma.Decimal(data.amount) } : {}),
        ...(data.frequency !== undefined ? { frequency: data.frequency } : {}),
        ...(data.nextPaymentDate !== undefined ? { nextPaymentDate: data.nextPaymentDate } : {}),
        ...(data.paymentMethod !== undefined ? { paymentMethod: data.paymentMethod } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
    });
    const row = await this.prisma.subscription.findFirstOrThrow({ where: { id, userId } });
    return this.toDomain(row as Row);
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.subscription.deleteMany({ where: { id, userId } });
  }
}
