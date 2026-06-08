import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Settings, SettingsRepository } from '../../domain/settings/ports';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaSettingsRepository implements SettingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string): Promise<Settings> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { usdRate: true, currency: true },
    });
    return { usdRate: user.usdRate.toFixed(4), currency: user.currency };
  }

  async updateUsdRate(userId: string, usdRate: string): Promise<Settings> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { usdRate: new Prisma.Decimal(usdRate) },
      select: { usdRate: true, currency: true },
    });
    return { usdRate: user.usdRate.toFixed(4), currency: user.currency };
  }
}
