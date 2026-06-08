import { Global, Module } from '@nestjs/common';
import { AUDIT_LOGGER } from '../../domain/audit/ports';
import { PrismaAuditLogger } from './prisma-audit-logger';

// Global: el log de auditoría está disponible para todos los módulos que mueven dinero (§V).
@Global()
@Module({
  providers: [{ provide: AUDIT_LOGGER, useClass: PrismaAuditLogger }],
  exports: [AUDIT_LOGGER],
})
export class AuditModule {}
