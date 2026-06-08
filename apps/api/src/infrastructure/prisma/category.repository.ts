import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { CategoryKind } from '@finanzas360/shared';
import type { Category } from '../../domain/category/category';
import type {
  CategoryRepository,
  CreateCategoryData,
  UpdateCategoryData,
} from '../../domain/category/ports';
import { ConflictError } from '../../domain/shared/errors';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaCategoryRepository implements CategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  listByUser(userId: string, kind?: CategoryKind): Promise<Category[]> {
    return this.prisma.category.findMany({
      where: { userId, ...(kind ? { kind } : {}) },
      orderBy: { name: 'asc' },
    });
  }

  findById(id: string, userId: string): Promise<Category | null> {
    return this.prisma.category.findFirst({ where: { id, userId } });
  }

  create(data: CreateCategoryData): Promise<Category> {
    return this.prisma.category.create({ data });
  }

  async update(id: string, userId: string, data: UpdateCategoryData): Promise<Category> {
    // updateMany respeta el aislamiento (filtra por userId); luego devolvemos la entidad.
    await this.prisma.category.updateMany({ where: { id, userId }, data });
    return this.prisma.category.findFirstOrThrow({ where: { id, userId } });
  }

  async delete(id: string, userId: string): Promise<void> {
    try {
      // deleteMany filtra por userId (aislamiento) y acepta where no-único.
      await this.prisma.category.deleteMany({ where: { id, userId } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2003' || error.code === 'P2014')
      ) {
        throw new ConflictError('La categoría tiene movimientos asociados y no puede eliminarse');
      }
      throw error;
    }
  }
}
