import type { CategoryKind } from '@finanzas360/shared';
import type { Category } from '../../../domain/category/category';
import type {
  CategoryRepository,
  CreateCategoryData,
  UpdateCategoryData,
} from '../../../domain/category/ports';
import { NotFoundError } from '../../../domain/shared/errors';

// Casos de uso de categorías (puros). Todos reciben el userId autenticado → aislamiento (FR-002).
export class CategoryUseCases {
  constructor(private readonly repo: CategoryRepository) {}

  list(userId: string, kind?: CategoryKind): Promise<Category[]> {
    return this.repo.listByUser(userId, kind);
  }

  create(userId: string, input: Omit<CreateCategoryData, 'userId'>): Promise<Category> {
    return this.repo.create({ ...input, userId });
  }

  async update(userId: string, id: string, input: UpdateCategoryData): Promise<Category> {
    const existing = await this.repo.findById(id, userId);
    if (!existing) {
      throw new NotFoundError('Categoría');
    }
    return this.repo.update(id, userId, input);
  }

  async remove(userId: string, id: string): Promise<void> {
    const existing = await this.repo.findById(id, userId);
    if (!existing) {
      throw new NotFoundError('Categoría');
    }
    await this.repo.delete(id, userId);
  }
}
