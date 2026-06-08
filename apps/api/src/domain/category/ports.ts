import type { CategoryKind } from '@finanzas360/shared';
import type { Category } from './category';

export const CATEGORY_REPOSITORY = 'CATEGORY_REPOSITORY';

export interface CreateCategoryData {
  userId: string;
  name: string;
  kind: CategoryKind;
  parentId: string | null;
}

export interface UpdateCategoryData {
  name?: string;
  kind?: CategoryKind;
  parentId?: string | null;
}

export interface CategoryRepository {
  listByUser(userId: string, kind?: CategoryKind): Promise<Category[]>;
  findById(id: string, userId: string): Promise<Category | null>;
  create(data: CreateCategoryData): Promise<Category>;
  update(id: string, userId: string, data: UpdateCategoryData): Promise<Category>;
  // Lanza ConflictError si la categoría está referenciada por ingresos/gastos.
  delete(id: string, userId: string): Promise<void>;
}
