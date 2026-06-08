import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuditEntry, AuditLogger } from '../../domain/audit/ports';
import { PrismaService } from '../prisma/prisma.service';

// Log de auditoría inmutable (append-only). No expone update/delete (Constitución §V).
@Injectable()
export class PrismaAuditLogger implements AuditLogger {
  constructor(private readonly prisma: PrismaService) {}

  async record(entry: AuditEntry): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        userId: entry.userId,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId,
        snapshot: (entry.snapshot ?? Prisma.JsonNull) as Prisma.InputJsonValue,
      },
    });
  }
}
