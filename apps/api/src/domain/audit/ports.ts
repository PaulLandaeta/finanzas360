import type { AuditAction } from '@finanzas360/shared';

// Puerto del log de auditoría inmutable (Constitución §V). La infraestructura lo implementa
// escribiendo (append-only) en la misma transacción que la operación auditada.

export const AUDIT_LOGGER = 'AUDIT_LOGGER';

export interface AuditEntry {
  userId: string;
  action: AuditAction;
  entity: string;
  entityId: string;
  snapshot?: Record<string, unknown>;
}

export interface AuditLogger {
  record(entry: AuditEntry): Promise<void>;
}
