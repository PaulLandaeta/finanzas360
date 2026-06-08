import type { SubscriptionFrequency } from '@finanzas360/shared';
import type { AuditLogger } from '../../../domain/audit/ports';
import type { ServiceRepository, UpdateServiceData } from '../../../domain/service/ports';
import type {
  HouseholdService,
  ServicePayment,
  UpcomingServicePayment,
} from '../../../domain/service/service';
import {
  ConflictError,
  DomainError,
  NotFoundError,
  ValidationError,
} from '../../../domain/shared/errors';
import { Money } from '../../../domain/shared/money';

export interface CreateServiceInput {
  name: string;
  recurring: boolean;
  frequency?: SubscriptionFrequency;
  defaultAmount?: string;
  variableAmount?: boolean;
  startDate?: Date;
}

export type UpdateServiceInput = Omit<UpdateServiceData, 'nextDueDate'>;

export class ServiceUseCases {
  constructor(
    private readonly repo: ServiceRepository,
    private readonly audit: AuditLogger,
  ) {}

  listServices(userId: string): Promise<HouseholdService[]> {
    return this.repo.listServices(userId);
  }

  async createService(userId: string, input: CreateServiceInput): Promise<HouseholdService> {
    assertRecurringConfig(input);
    return this.repo.createService({
      userId,
      name: input.name,
      recurring: input.recurring,
      frequency: input.recurring ? (input.frequency ?? 'MONTHLY') : null,
      defaultAmount: input.recurring ? (input.defaultAmount ?? null) : null,
      variableAmount: input.variableAmount ?? false,
      startDate: input.recurring ? (input.startDate ?? null) : null,
      // El cursor arranca en la primera fecha; el cron generará desde aquí (incluye catch-up).
      nextDueDate: input.recurring ? (input.startDate ?? null) : null,
    });
  }

  async updateService(
    userId: string,
    id: string,
    input: UpdateServiceInput,
  ): Promise<HouseholdService> {
    const current = await this.assertService(userId, id);
    const patch: UpdateServiceData = { ...input };
    // Si se (re)activa la recurrencia y no hay cursor, anclar a startDate.
    if (input.recurring === true) {
      const startDate = input.startDate ?? current.startDate;
      if (!startDate) {
        throw new ValidationError('Una recurrencia requiere fecha de inicio');
      }
      if (current.nextDueDate === null) {
        patch.nextDueDate = startDate;
      }
    }
    return this.repo.updateService(id, userId, patch);
  }

  async removeService(userId: string, id: string): Promise<void> {
    await this.assertService(userId, id);
    await this.repo.deleteService(id, userId);
  }

  async listPayments(userId: string, serviceId: string): Promise<ServicePayment[]> {
    await this.assertService(userId, serviceId);
    return this.repo.listPayments(serviceId, userId);
  }

  upcoming(userId: string): Promise<UpcomingServicePayment[]> {
    return this.repo.upcoming(userId);
  }

  async registerPayment(
    userId: string,
    serviceId: string,
    input: { amount: string; dueDate: Date },
  ): Promise<ServicePayment> {
    await this.assertService(userId, serviceId);
    if (!Money.of(input.amount).isPositive()) {
      throw new DomainError('VALIDATION_ERROR', 'El monto debe ser mayor que 0');
    }
    const payment = await this.repo.createPayment({ serviceId, ...input });
    await this.audit.record({
      userId,
      action: 'CREATE',
      entity: 'ServicePayment',
      entityId: payment.id,
      snapshot: { serviceId, amount: payment.amount },
    });
    return payment;
  }

  // Ajustar el monto de un pago PENDING (servicios variables: luz/agua al llegar la factura).
  async editPaymentAmount(
    userId: string,
    paymentId: string,
    amount: string,
  ): Promise<ServicePayment> {
    const payment = await this.repo.findPayment(paymentId, userId);
    if (!payment) {
      throw new NotFoundError('Pago');
    }
    if (payment.status === 'PAID') {
      throw new ConflictError('No se puede editar un pago ya pagado');
    }
    if (!Money.of(amount).isPositive()) {
      throw new DomainError('VALIDATION_ERROR', 'El monto debe ser mayor que 0');
    }
    const updated = await this.repo.updatePaymentAmount(paymentId, userId, amount);
    await this.audit.record({
      userId,
      action: 'UPDATE',
      entity: 'ServicePayment',
      entityId: paymentId,
      snapshot: { amount },
    });
    return updated;
  }

  async markPaid(userId: string, paymentId: string, paidDate: Date): Promise<ServicePayment> {
    const payment = await this.repo.findPayment(paymentId, userId);
    if (!payment) {
      throw new NotFoundError('Pago');
    }
    if (payment.status === 'PAID') {
      throw new ConflictError('El pago ya está marcado como pagado');
    }
    const updated = await this.repo.markPaid(paymentId, userId, paidDate);
    await this.audit.record({
      userId,
      action: 'UPDATE',
      entity: 'ServicePayment',
      entityId: paymentId,
      snapshot: { status: 'PAID', paidDate: paidDate.toISOString().slice(0, 10) },
    });
    return updated;
  }

  private async assertService(userId: string, serviceId: string): Promise<HouseholdService> {
    const service = await this.repo.findService(serviceId, userId);
    if (!service) {
      throw new NotFoundError('Servicio');
    }
    return service;
  }
}

function assertRecurringConfig(input: CreateServiceInput): void {
  if (!input.recurring) return;
  if (!input.startDate) {
    throw new ValidationError('Un servicio recurrente requiere fecha de inicio');
  }
  if (!input.defaultAmount || !Money.of(input.defaultAmount).isPositive()) {
    throw new ValidationError('Un servicio recurrente requiere un monto estimado mayor que 0');
  }
}
