import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CategoryKind } from '@finanzas360/shared';
import { CategoryUseCases } from '../../application/use-cases/category/category.use-cases';
import type { Category } from '../../domain/category/category';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

export const CATEGORY_USE_CASES = 'CATEGORY_USE_CASES';

@Controller('categories')
@UseGuards(JwtAuthGuard)
export class CategoryController {
  constructor(@Inject(CATEGORY_USE_CASES) private readonly useCases: CategoryUseCases) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('kind') kind?: CategoryKind,
  ): Promise<Category[]> {
    return this.useCases.list(user.id, kind);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCategoryDto,
  ): Promise<Category> {
    return this.useCases.create(user.id, {
      name: dto.name,
      kind: dto.kind,
      parentId: dto.parentId ?? null,
    });
  }

  @Put(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ): Promise<Category> {
    return this.useCases.update(user.id, id, {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.kind !== undefined ? { kind: dto.kind } : {}),
      ...(dto.parentId !== undefined ? { parentId: dto.parentId } : {}),
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.useCases.remove(user.id, id);
  }
}
