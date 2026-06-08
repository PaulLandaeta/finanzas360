import { IsEnum, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';
import { CategoryKind } from '@finanzas360/shared';

export class CreateCategoryDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsEnum(CategoryKind)
  kind!: CategoryKind;

  @IsOptional()
  @IsUUID()
  parentId?: string;
}

export class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsEnum(CategoryKind)
  kind?: CategoryKind;

  @IsOptional()
  @IsUUID()
  parentId?: string;
}
