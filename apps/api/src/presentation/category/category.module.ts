import { Module } from '@nestjs/common';
import { CategoryUseCases } from '../../application/use-cases/category/category.use-cases';
import { CATEGORY_REPOSITORY, type CategoryRepository } from '../../domain/category/ports';
import { PrismaCategoryRepository } from '../../infrastructure/prisma/category.repository';
import { CATEGORY_USE_CASES, CategoryController } from './category.controller';

@Module({
  controllers: [CategoryController],
  providers: [
    { provide: CATEGORY_REPOSITORY, useClass: PrismaCategoryRepository },
    {
      provide: CATEGORY_USE_CASES,
      useFactory: (repo: CategoryRepository) => new CategoryUseCases(repo),
      inject: [CATEGORY_REPOSITORY],
    },
  ],
})
export class CategoryModule {}
