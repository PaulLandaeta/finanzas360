import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Account } from '../../domain/account/account';
import type {
  AccountCurrencySum,
  AccountRepository,
  CreateAccountData,
  UpdateAccountData,
} from '../../domain/account/ports';
import { ConflictError } from '../../domain/shared/errors';
import { PrismaService } from './prisma.service';

// Viola @@unique([userId, name]) → conflicto de dominio.
function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
}

@Injectable()
export class PrismaAccountRepository implements AccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string): Promise<Account[]> {
    return this.prisma.account.findMany({ where: { userId }, orderBy: { name: 'asc' } });
  }

  findById(id: string, userId: string): Promise<Account | null> {
    return this.prisma.account.findFirst({ where: { id, userId } });
  }

  async create(data: CreateAccountData): Promise<Account> {
    try {
      return await this.prisma.account.create({ data });
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new ConflictError('Ya existe una cuenta con ese nombre');
      }
      throw e;
    }
  }

  async update(id: string, userId: string, data: UpdateAccountData): Promise<Account> {
    try {
      await this.prisma.account.updateMany({ where: { id, userId }, data });
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new ConflictError('Ya existe una cuenta con ese nombre');
      }
      throw e;
    }
    return this.prisma.account.findFirstOrThrow({ where: { id, userId } });
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.account.deleteMany({ where: { id, userId } });
  }

  async incomeTotalsByAccount(userId: string): Promise<AccountCurrencySum[]> {
    const groups = await this.prisma.income.groupBy({
      by: ['accountId', 'currency'],
      where: { userId, accountId: { not: null } },
      _sum: { amount: true },
      orderBy: [{ accountId: 'asc' }, { currency: 'asc' }],
    });
    return groups.map((g) => ({
      accountId: g.accountId as string,
      currency: g.currency,
      total: (g._sum.amount ?? new Prisma.Decimal(0)).toFixed(2),
    }));
  }

  async expenseTotalsByAccount(userId: string): Promise<AccountCurrencySum[]> {
    const groups = await this.prisma.expense.groupBy({
      by: ['accountId', 'currency'],
      where: { userId, accountId: { not: null } },
      _sum: { amount: true },
      orderBy: [{ accountId: 'asc' }, { currency: 'asc' }],
    });
    return groups.map((g) => ({
      accountId: g.accountId as string,
      currency: g.currency,
      total: (g._sum.amount ?? new Prisma.Decimal(0)).toFixed(2),
    }));
  }
}
