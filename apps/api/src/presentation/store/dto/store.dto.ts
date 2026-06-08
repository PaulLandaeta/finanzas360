import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Matches, Max, Min, MinLength } from 'class-validator';
import { StoreStatus } from '@finanzas360/shared';

const MONEY_REGEX = /^\d+(\.\d{1,2})?$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class CreateStoreDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(StoreStatus)
  status!: StoreStatus;
}

export class CreateProductDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @Matches(MONEY_REGEX, { message: 'purchasePrice debe ser decimal' })
  purchasePrice!: string;

  @Matches(MONEY_REGEX, { message: 'salePrice debe ser decimal' })
  salePrice!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  currentStock!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  minStock!: number;
}

export class RegisterSaleDto {
  @IsUUID()
  productId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @Matches(DATE_REGEX, { message: 'date debe tener formato YYYY-MM-DD' })
  date!: string;
}

export class PeriodQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number;
}
