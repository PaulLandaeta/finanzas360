import type { SubscriptionStatus } from '@finanzas360/shared';
import type { AuditLogger } from '../../../domain/audit/ports';
import type { Subscription } from '../../../domain/subscription/subscription';
import type {
  CreateSubscriptionData,
  SubscriptionRepository,
  SubscriptionSummary,
  UpdateSubscriptionData,
  UpcomingPayment,
} from '../../../domain/subscription/ports';
import { monthlyCost } from '../../../domain/subscription/subscription-math';
import { NotFoundError } from '../../../domain/shared/errors';
import { Money } from '../../../domain/shared/money';

const UPCOMING_LIMIT = 10;

export class SubscriptionUseCases {
  constructor(
    private readonly repo: SubscriptionRepository,
    private readonly audit: AuditLogger,
  ) {}

  list(userId: string): Promise<Subscription[]> {
    return this.repo.list(userId);
  }

  // Costo mensual prorrateado de una suscripción (para presentación; no se persiste).
  monthlyCostOf(sub: Subscription): string {
    return monthlyCost(sub.amount, sub.frequency).toString();
  }

  async create(userId: string, input: Omit<CreateSubscriptionData, 'userId'>): Promise<Subscription> {
    const sub = await this.repo.create({ ...input, userId });
    await this.audit.record({
      userId,
      action: 'CREATE',
      entity: 'Subscription',
      entityId: sub.id,
      snapshot: { name: sub.name, amount: sub.amount, frequency: sub.frequency },
    });
    return sub;
  }

  async update(userId: string, id: string, input: UpdateSubscriptionData): Promise<Subscription> {
    await this.assertExists(userId, id);
    const sub = await this.repo.update(id, userId, input);
    await this.audit.record({
      userId,
      action: 'UPDATE',
      entity: 'Subscription',
      entityId: sub.id,
      snapshot: { ...input },
    });
    return sub;
  }

  cancel(userId: string, id: string): Promise<Subscription> {
    return this.changeStatus(userId, id, 'CANCELLED');
  }

  pause(userId: string, id: string): Promise<Subscription> {
    return this.changeStatus(userId, id, 'PAUSED');
  }

  activate(userId: string, id: string): Promise<Subscription> {
    return this.changeStatus(userId, id, 'ACTIVE');
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.assertExists(userId, id);
    await this.audit.record({ userId, action: 'DELETE', entity: 'Subscription', entityId: id });
    await this.repo.delete(id, userId);
  }

  async summary(userId: string): Promise<SubscriptionSummary> {
    const subs = await this.repo.list(userId);
    const active = subs.filter((s) => s.status === 'ACTIVE');

    let total = Money.zero();
    const byFreq = new Map<Subscription['frequency'], Money>();
    for (const s of active) {
      const cost = monthlyCost(s.amount, s.frequency);
      total = total.add(cost);
      byFreq.set(s.frequency, (byFreq.get(s.frequency) ?? Money.zero()).add(cost));
    }

    const upcoming: UpcomingPayment[] = [...active]
      .sort((a, b) => a.nextPaymentDate.getTime() - b.nextPaymentDate.getTime())
      .slice(0, UPCOMING_LIMIT)
      .map((s) => ({
        id: s.id,
        name: s.name,
        amount: s.amount,
        monthlyCost: monthlyCost(s.amount, s.frequency).toString(),
        frequency: s.frequency,
        nextPaymentDate: s.nextPaymentDate,
      }));

    return {
      monthlyTotal: total.round().toString(),
      activeCount: active.length,
      byFrequency: [...byFreq.entries()].map(([frequency, m]) => ({
        frequency,
        monthlyTotal: m.round().toString(),
      })),
      upcoming,
    };
  }

  private async changeStatus(
    userId: string,
    id: string,
    status: SubscriptionStatus,
  ): Promise<Subscription> {
    await this.assertExists(userId, id);
    const sub = await this.repo.update(id, userId, { status });
    await this.audit.record({
      userId,
      action: 'UPDATE',
      entity: 'Subscription',
      entityId: id,
      snapshot: { status },
    });
    return sub;
  }

  private async assertExists(userId: string, id: string): Promise<void> {
    const sub = await this.repo.findById(id, userId);
    if (!sub) {
      throw new NotFoundError('Suscripción');
    }
  }
}
