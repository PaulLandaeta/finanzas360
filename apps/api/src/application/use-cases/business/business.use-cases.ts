import type { Business } from '../../../domain/business/business';
import type {
  BusinessRepository,
  BusinessSummary,
  CreateBusinessData,
  UpdateBusinessData,
} from '../../../domain/business/ports';
import { ConflictError, NotFoundError } from '../../../domain/shared/errors';

export class BusinessUseCases {
  constructor(private readonly repo: BusinessRepository) {}

  list(userId: string): Promise<Business[]> {
    return this.repo.list(userId);
  }

  create(userId: string, input: Omit<CreateBusinessData, 'userId'>): Promise<Business> {
    return this.repo.create({ ...input, userId });
  }

  async update(userId: string, id: string, input: UpdateBusinessData): Promise<Business> {
    await this.assertExists(userId, id);
    return this.repo.update(id, userId, input);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.assertExists(userId, id);
    const movements = await this.repo.countMovements(id, userId);
    if (movements > 0) {
      throw new ConflictError(
        'El emprendimiento tiene ingresos o gastos asociados y no puede eliminarse',
      );
    }
    await this.repo.delete(id, userId);
  }

  async summary(userId: string, id: string, month?: number, year?: number): Promise<BusinessSummary> {
    const summary = await this.repo.summary(userId, id, month, year);
    if (!summary) {
      throw new NotFoundError('Emprendimiento');
    }
    return summary;
  }

  comparison(userId: string, month?: number, year?: number): Promise<BusinessSummary[]> {
    return this.repo.comparison(userId, month, year);
  }

  private async assertExists(userId: string, id: string): Promise<void> {
    const business = await this.repo.findById(id, userId);
    if (!business) {
      throw new NotFoundError('Emprendimiento');
    }
  }
}
